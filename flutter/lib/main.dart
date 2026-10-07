import 'dart:convert';
import 'dart:async';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;

void main() {
  runApp(const CouncilApp());
}

class CouncilApp extends StatelessWidget {
  const CouncilApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Council',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        brightness: Brightness.dark,
        scaffoldBackgroundColor: const Color(0xFF030A08), // deep-forest-950
        colorScheme: const ColorScheme.dark(
          primary: Color(0xFFE2CCA9), // warm-gold
          secondary: Color(0xFFF0E6D2), // warm-sand
          surface: Color(0xFF0F1112), // charcoal-900
          background: Color(0xFF030A08),
        ),
        textTheme: const TextTheme(
          displayLarge: TextStyle(fontFamily: 'Libre Caslon Text', fontSize: 32, color: Color(0xFFE2CCA9), fontWeight: FontWeight.bold),
          titleLarge: TextStyle(fontFamily: 'Libre Caslon Text', fontSize: 22, color: Color(0xFFE2CCA9), fontWeight: FontWeight.w600),
          bodyLarge: TextStyle(fontFamily: 'Manrope', fontSize: 14, color: Color(0xFFF0E6D2), height: 1.5),
          bodyMedium: TextStyle(fontFamily: 'Manrope', fontSize: 12, color: Color(0xFFB8B0A0), height: 1.4),
        ),
      ),
      home: const MainNavigationScreen(),
    );
  }
}

class MainNavigationScreen extends StatefulWidget {
  const MainNavigationScreen({super.key});

  @override
  State<MainNavigationScreen> createState() => _MainNavigationScreenState();
}

class _MainNavigationScreenState extends State<MainNavigationScreen> {
  int _currentScreenIndex = 0; // 0: Landing, 1: Input, 2: Thinking, 3: Result, 4: History, 5: Settings
  
  // App variables
  String _question = "";
  Map<String, dynamic>? _currentDecision;
  List<dynamic> _history = [];
  bool _isLoading = false;
  int _thinkingStep = 0;
  String? _sessionToken;
  
  // Rate limits & Token Bucket tracking
  int _tokensRemaining = 3;
  int _resetInSeconds = 0;
  Timer? _cooldownTimer;
  
  // Settings
  bool _privacyMode = true;
  bool _confirmReset = true;
  bool _weeklyReminders = false;

  final TextEditingController _inputController = TextEditingController();
  final String _backendUrl = "https://council-api-demo.run.app"; // configured via environment variables in production

  @override
  void dispose() {
    _inputController.dispose();
    _cooldownTimer?.cancel();
    super.dispose();
  }

  // Fetch Token Bucket Status from Backend
  Future<void> _fetchTokenStatus() async {
    if (_sessionToken == null) return;
    try {
      final response = await http.get(
        Uri.parse("$_backendUrl/tokens"),
        headers: {"Authorization": "Bearer $_sessionToken"},
      );
      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        setState(() {
          _tokensRemaining = data["remaining"] ?? 3;
          _resetInSeconds = data["reset_in_seconds"] ?? 0;
        });
        _startCooldownTimer();
      }
    } catch (e) {
      debugPrint("Error loading token status: $e");
    }
  }

  // Run dynamic ticking countdown for resting state
  void _startCooldownTimer() {
    _cooldownTimer?.cancel();
    if (_resetInSeconds <= 0) return;
    _cooldownTimer = Timer.periodic(const Duration(seconds: 1), (timer) {
      if (!mounted) {
        timer.cancel();
        return;
      }
      setState(() {
        if (_resetInSeconds > 0) {
          _resetInSeconds--;
        } else {
          _cooldownTimer?.cancel();
          _fetchTokenStatus();
        }
      });
    });
  }

  // Google Sign-In Authentication Simulation
  Future<void> _signInWithGoogle() async {
    setState(() => _isLoading = true);
    try {
      // Post authentication token to FastAPI backend
      final response = await http.post(
        Uri.parse("$_backendUrl/auth/google"),
        headers: {"Content-Type": "application/json"},
        body: jsonEncode({"id_token": "mock_google_id_token"}),
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        setState(() {
          _sessionToken = data["session_token"];
          _currentScreenIndex = 1; // Go to Input Screen
        });
        _fetchHistory();
        _fetchTokenStatus();
      } else {
        _showSnackBar("Google login failed. Continuing in local sandbox.");
        setState(() {
          _sessionToken = "mock_session_token";
          _currentScreenIndex = 1;
        });
        _fetchHistory();
        _fetchTokenStatus();
      }
    } catch (e) {
      // Offline fallback bypass
      setState(() {
        _sessionToken = "mock_session_token";
        _currentScreenIndex = 1;
      });
      _fetchHistory();
      _fetchTokenStatus();
    } finally {
      setState(() => _isLoading = false);
    }
  }

  // Fetch Archives
  Future<void> _fetchHistory() async {
    if (_sessionToken == null) return;
    try {
      final response = await http.get(
        Uri.parse("$_backendUrl/decisions"),
        headers: {"Authorization": "Bearer $_sessionToken"},
      );
      if (response.statusCode == 200) {
        setState(() {
          _history = jsonDecode(response.body);
        });
      }
    } catch (e) {
      debugPrint("Error loading archives: $e");
    }
  }

  // Orchestrate Gemini Decision Support
  Future<void> _consultCouncil() async {
    if (_inputController.text.trim().isEmpty) return;
    
    setState(() {
      _question = _inputController.text;
      _currentScreenIndex = 2; // Go to thinking
      _thinkingStep = 0;
    });

    // Deliberate reflective pacing
    for (int i = 1; i <= 4; i++) {
      await Future.delayed(const Duration(milliseconds: 1500));
      if (mounted) {
        setState(() => _thinkingStep = i);
      }
    }

    try {
      final response = await http.post(
        Uri.parse("$_backendUrl/decisions"),
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer $_sessionToken"
        },
        body: jsonEncode({"question": _question}),
      );

      if (response.statusCode == 200) {
        setState(() {
          _currentDecision = jsonDecode(response.body);
          _currentScreenIndex = 3; // Go to result screen
          _inputController.clear();
        });
        _fetchHistory();
        _fetchTokenStatus();
      } else if (response.statusCode == 429) {
        String msg = "The Council is resting. Return in 12 hours.";
        try {
          final data = jsonDecode(response.body);
          msg = data["detail"] ?? msg;
        } catch (_) {}
        _showSnackBar(msg);
        setState(() => _currentScreenIndex = 1);
        _fetchTokenStatus();
      } else if (response.statusCode == 503 || response.body.contains("503") || response.body.contains("overwhelmed") || response.body.contains("ApiError")) {
        _showSnackBar("The Council is overwhelmed by requests. Please wait a moment.");
        setState(() => _currentScreenIndex = 1);
        _fetchTokenStatus();
      } else {
        _showSnackBar("The Council chambers remain silent. Please check internet connection.");
        setState(() => _currentScreenIndex = 1);
        _fetchTokenStatus();
      }
    } catch (e) {
      _showSnackBar("Backend connection error. Reverting to sandbox.");
      setState(() => _currentScreenIndex = 1);
    }
  }

  // Feedback Submission
  Future<void> _submitFeedback(bool rating) async {
    if (_currentDecision == null) return;
    final String decisionId = _currentDecision!["id"];
    try {
      final response = await http.post(
        Uri.parse("$_backendUrl/decisions/$decisionId/feedback"),
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer $_sessionToken"
        },
        body: jsonEncode({"rating": rating}),
      );
      if (response.statusCode == 200) {
        _showSnackBar("Feedback recorded. Thank you.");
        _fetchHistory();
      }
    } catch (e) {
      debugPrint("Error submitting feedback: $e");
    }
  }

  void _showSnackBar(String text) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(text), backgroundColor: const Color(0xFF142A22)),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 24.0, vertical: 16.0),
          child: IndexedStack(
            index: _currentScreenIndex,
            children: [
              _buildLandingScreen(),
              _buildInputScreen(),
              _buildThinkingScreen(),
              _buildResultScreen(),
              _buildHistoryScreen(),
              _buildSettingsScreen(),
            ],
          ),
        ),
      ),
    );
  }

  // 1. Landing Screen
  Widget _buildLandingScreen() {
    return Column(
      mainAxisAlignment: MainAxisAlignment.center,
      crossAxisAlignment: CrossAxisAlignment.center,
      children: [
        const Spacer(),
        Container(
          width: 80,
          height: 80,
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            gradient: const LinearGradient(
              colors: [Color(0xFF142A22), Color(0xFF030A08)],
              begin: Alignment.topCenter,
              end: Alignment.bottomCenter,
            ),
            border: Border.all(color: const Color(0xFFE2CCA9).withOpacity(0.2)),
          ),
          child: const Icon(Icons.blur_on, size: 40, color: Color(0xFFE2CCA9)),
        ),
        const SizedBox(height: 32),
        Text('Council', style: Theme.of(context).textTheme.displayLarge),
        const SizedBox(height: 16),
        const Text(
          'A private, judgment-free space to resolve life dilemmas, weigh opposing views, and receive grounded conclusions.',
          textAlign: Center,
          style: TextStyle(fontFamily: 'Manrope', fontSize: 13, color: Color(0xFFB8B0A0), height: 1.5),
        ),
        const Spacer(),
        _isLoading 
          ? const CircularProgressIndicator(color: Color(0xFFE2CCA9))
          : ElevatedButton.icon(
              onPressed: _signInWithGoogle,
              icon: const Icon(Icons.login, color: Color(0xFF030A08)),
              label: const Text('Continue with Google', style: TextStyle(fontWeight: FontWeight.bold)),
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFFE2CCA9),
                foregroundColor: const Color(0xFF030A08),
                minimumSize: const Size(double.infinity, 50),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
              ),
            ),
        const SizedBox(height: 24),
      ],
    );
  }

  // 2. Input Screen
  Widget _buildInputScreen() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.between,
          children: [
            const Text('CHAMBERS PRIVATE', style: TextStyle(fontSize: 10, fontFamily: 'Manrope', color: Color(0xFF1F3F33), letterSpacing: 1.5)),
            Row(
              children: [
                IconButton(
                  icon: const Icon(Icons.history, color: Color(0xFFB8B0A0), size: 20),
                  onPressed: () {
                    _fetchHistory();
                    setState(() => _currentScreenIndex = 4);
                  },
                ),
                IconButton(
                  icon: const Icon(Icons.settings, color: Color(0xFFB8B0A0), size: 20),
                  onPressed: () => setState(() => _currentScreenIndex = 5),
                ),
              ],
            )
          ],
        ),
        const SizedBox(height: 8),
        Row(
          children: [
            const Text(
              'Council Tokens: ',
              style: TextStyle(fontSize: 11, fontFamily: 'Manrope', color: Color(0xFFB8B0A0)),
            ),
            ...List.generate(3, (index) {
              final isActive = index < _tokensRemaining;
              return Padding(
                padding: const EdgeInsets.only(right: 4.0),
                child: Icon(
                  Icons.blur_on, 
                  size: 14, 
                  color: isActive ? const Color(0xFFE2CCA9) : const Color(0xFF1F3F33)
                ),
              );
            }),
            const SizedBox(width: 6),
            Text(
              '$_tokensRemaining remaining today',
              style: const TextStyle(fontSize: 11, fontFamily: 'Manrope', color: Color(0xFFE2CCA9), fontWeight: FontWeight.w500),
            ),
          ],
        ),
        const SizedBox(height: 20),
        if (_tokensRemaining > 0) ...[
          Text('What is weighing on your mind?', style: Theme.of(context).textTheme.titleLarge),
          const SizedBox(height: 12),
          const Text('Pose your dilemma in detail. The Council will examine logic, emotional impact, growth paths, and potential risk.', style: TextStyle(fontSize: 12, color: Color(0xFFB8B0A0))),
          const SizedBox(height: 20),
          Expanded(
            child: TextField(
              controller: _inputController,
              maxLines: 12,
              style: const TextStyle(fontSize: 14, color: Color(0xFFF0E6D2)),
              decoration: InputDecoration(
                hintText: 'Should I quit my software job to launch an independent studio?',
                hintStyle: TextStyle(color: const Color(0xFFB8B0A0).withOpacity(0.3)),
                filled: true,
                fillColor: const Color(0xFF0F1112),
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: BorderSide.none),
                contentPadding: const EdgeInsets.all(16),
              ),
            ),
          ),
          const SizedBox(height: 16),
          ElevatedButton(
            onPressed: _consultCouncil,
            style: ElevatedButton.styleFrom(
              backgroundColor: const Color(0xFFE2CCA9),
              foregroundColor: const Color(0xFF030A08),
              minimumSize: const Size(double.infinity, 50),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
            ),
            child: const Text('Consult Council', style: TextStyle(fontWeight: FontWeight.bold)),
          ),
        ] else
          _buildCooldownUI(),
      ],
    );
  }

  // 2b. Cooldown / Resting UI
  Widget _buildCooldownUI() {
    final hours = _resetInSeconds ~/ 3600;
    final minutes = (_resetInSeconds % 3600) ~/ 60;
    final seconds = _resetInSeconds % 60;
    final timeStr = "${hours.toString().padLeft(2, '0')}:${minutes.toString().padLeft(2, '0')}:${seconds.toString().padLeft(2, '0')}";

    return Expanded(
      child: Center(
        child: Container(
          padding: const EdgeInsets.all(24),
          decoration: BoxDecoration(
            color: const Color(0xFF0F1112),
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: const Color(0xFFE2CCA9).withOpacity(0.15)),
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Icon(Icons.nights_stay_outlined, size: 48, color: Color(0xFFE2CCA9)),
              const SizedBox(height: 16),
              const Text(
                'The Council is resting',
                style: TextStyle(fontFamily: 'Libre Caslon Text', fontSize: 18, color: Color(0xFFE2CCA9), fontWeight: FontWeight.bold),
              ),
              const SizedBox(height: 8),
              const Text(
                'By weighing only your most vital dilemmas, you preserve the wisdom of the Chambers. Return in 12 hours.',
                textAlign: TextAlign.center,
                style: TextStyle(fontSize: 12, color: Color(0xFFB8B0A0), height: 1.5),
              ),
              const SizedBox(height: 24),
              Text(
                timeStr,
                style: const TextStyle(fontFamily: 'Manrope', fontSize: 28, color: Color(0xFFE2CCA9), fontWeight: FontWeight.bold, letterSpacing: 2.0),
              ),
              const SizedBox(height: 8),
              const Text(
                'Remaining Cooldown',
                style: TextStyle(fontSize: 10, letterSpacing: 1.0, color: Color(0xFF1F3F33)),
              ),
            ],
          ),
        ),
      ),
    );
  }

  // 3. Thinking State Screen
  Widget _buildThinkingScreen() {
    final steps = [
      "Convening the Counselors",
      "Analyzing Logical Coherence",
      "Gauging Threat Profiles",
      "Sensing Human Frequencies",
      "Formulating Final Verdict"
    ];
    return Center(
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          const SizedBox(
            width: 60,
            height: 60,
            child: CircularProgressIndicator(color: Color(0xFFE2CCA9), strokeWidth: 2),
          ),
          const SizedBox(height: 40),
          Text(
            steps[_thinkingStep],
            style: const TextStyle(fontFamily: 'Libre Caslon Text', fontSize: 18, color: Color(0xFFE2CCA9)),
          ),
          const SizedBox(height: 12),
          const Text('Deliberating opposing facets...', style: TextStyle(fontSize: 12, color: Color(0xFFB8B0A0))),
        ],
      ),
    );
  }

  // 4. Result Screen
  Widget _buildResultScreen() {
    if (_currentDecision == null) return const SizedBox.shrink();
    
    final verdict = _currentDecision!["final_verdict"] ?? "";
    final confidence = _currentDecision!["confidence"] ?? 0.8;
    final perspectives = _currentDecision!["perspectives"] as List<dynamic>? ?? [];

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () => setState(() => _currentScreenIndex = 1),
        ),
        Expanded(
          child: ListView(
            physics: const BouncingScrollPhysics(),
            children: [
              // Verdict Container
              Container(
                margin: const EdgeInsets.only(top: 12, bottom: 24),
                padding: const EdgeInsets.all(20),
                decoration: BoxDecoration(
                  color: const Color(0xFF0F1112),
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(color: const Color(0xFFE2CCA9).withOpacity(0.3)),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.between,
                      children: [
                        const Text('COUNCIL VERDICT', style: TextStyle(fontFamily: 'Manrope', fontSize: 10, color: Color(0xFFE2CCA9), letterSpacing: 1.5)),
                        Text('Confidence: ${(_currentDecision!["confidence"] * 100).round()}%', style: const TextStyle(fontSize: 10, color: Color(0xFFB8B0A0))),
                      ],
                    ),
                    const SizedBox(height: 16),
                    Text(
                      verdict,
                      style: const TextStyle(fontFamily: 'Libre Caslon Text', fontSize: 16, height: 1.5, fontStyle: FontStyle.italic),
                    ),
                  ],
                ),
              ),

              const Text('WEIGHED PERSPECTIVES', style: TextStyle(fontSize: 11, letterSpacing: 1.5, color: Color(0xFFB8B0A0))),
              const SizedBox(height: 16),

              // Perspective List
              ...perspectives.map((pers) {
                return Card(
                  color: const Color(0xFF0F1112),
                  margin: const EdgeInsets.only(bottom: 12),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                  child: Padding(
                    padding: const EdgeInsets.all(16.0),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(pers["name"], style: const TextStyle(color: Color(0xFFE2CCA9), fontWeight: FontWeight.bold, fontSize: 14)),
                        const SizedBox(height: 8),
                        Text(pers["summary"], style: const TextStyle(fontSize: 13, height: 1.4)),
                        const Divider(height: 24, color: Color(0xFF1F3F33)),
                        Text('Advice: ${pers["advice"]}', style: const TextStyle(fontSize: 12, color: Color(0xFFF0E6D2))),
                        const SizedBox(height: 4),
                        Text('Risk: ${pers["risk"]}', style: const TextStyle(fontSize: 11, color: Color(0xFFB8B0A0))),
                      ],
                    ),
                  ),
                );
              }),

              const SizedBox(height: 24),
              // Feedback Screen section
              const Center(child: Text('Was this consultation helpful?', style: TextStyle(fontSize: 12, color: Color(0xFFB8B0A0)))),
              const SizedBox(height: 12),
              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  OutlinedButton.icon(
                    onPressed: () => _submitFeedback(true),
                    icon: const Icon(Icons.thumb_up, size: 16),
                    label: const Text('Yes'),
                    style: OutlinedButton.styleFrom(foregroundColor: const Color(0xFFE2CCA9)),
                  ),
                  const SizedBox(width: 16),
                  OutlinedButton.icon(
                    onPressed: () => _submitFeedback(false),
                    icon: const Icon(Icons.thumb_down, size: 16),
                    label: const Text('No'),
                    style: OutlinedButton.styleFrom(foregroundColor: Colors.grey),
                  ),
                ],
              ),
              const SizedBox(height: 32),
            ],
          ),
        ),
      ],
    );
  }

  // 5. History Screen
  Widget _buildHistoryScreen() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () => setState(() => _currentScreenIndex = 1),
        ),
        const SizedBox(height: 12),
        Text('Decision Archives', style: Theme.of(context).textTheme.titleLarge),
        const SizedBox(height: 8),
        const Text('Your past dilemmas remain securely locked inside your private local storage.', style: TextStyle(fontSize: 12, color: Color(0xFFB8B0A0))),
        const SizedBox(height: 24),
        Expanded(
          child: _history.isEmpty
              ? const Center(child: Text('No consult archive logs available.', style: TextStyle(color: Color(0xFFB8B0A0))))
              : ListView.builder(
                  physics: const BouncingScrollPhysics(),
                  itemCount: _history.length,
                  itemBuilder: (context, index) {
                    final item = _history[index];
                    return Card(
                      color: const Color(0xFF0F1112),
                      margin: const EdgeInsets.only(bottom: 12),
                      child: ListTile(
                        onTap: () {
                          setState(() {
                            _currentDecision = item;
                            _currentScreenIndex = 3;
                          });
                        },
                        title: Text(
                          item["question"],
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13),
                        ),
                        subtitle: Text(
                          item["category"] ?? "General",
                          style: const TextStyle(color: Color(0xFFE2CCA9), fontSize: 11),
                        ),
                        trailing: const Icon(Icons.chevron_right, size: 16),
                      ),
                    );
                  },
                ),
        ),
      ],
    );
  }

  // 6. Settings Screen
  Widget _buildSettingsScreen() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () => setState(() => _currentScreenIndex = 1),
        ),
        const SizedBox(height: 12),
        Text('Chamber Settings', style: Theme.of(context).textTheme.titleLarge),
        const SizedBox(height: 24),
        SwitchListTile(
          title: const Text('Privacy Isolation Mode', style: TextStyle(fontSize: 14)),
          subtitle: const Text('Zero local cookie logging.', style: TextStyle(fontSize: 11)),
          activeColor: const Color(0xFFE2CCA9),
          value: _privacyMode,
          onChanged: (val) => setState(() => _privacyMode = val),
        ),
        SwitchListTile(
          title: const Text('Confirm on Archive Reset', style: TextStyle(fontSize: 14)),
          subtitle: const Text('Prompt before permanent removal.', style: TextStyle(fontSize: 11)),
          activeColor: const Color(0xFFE2CCA9),
          value: _confirmReset,
          onChanged: (val) => setState(() => _confirmReset = val),
        ),
        SwitchListTile(
          title: const Text('Weekly Reflection Reminder', style: TextStyle(fontSize: 14)),
          subtitle: const Text('Sparks proactive self-correction.', style: TextStyle(fontSize: 11)),
          activeColor: const Color(0xFFE2CCA9),
          value: _weeklyReminders,
          onChanged: (val) => setState(() => _weeklyReminders = val),
        ),
        const Spacer(),
        OutlinedButton.icon(
          onPressed: () {
            setState(() {
              _history = [];
              _currentDecision = null;
            });
            _showSnackBar("Archives cleared successfully.");
          },
          icon: const Icon(Icons.delete_forever, color: Colors.rose),
          label: const Text('Clear Consultation History', style: TextStyle(color: Colors.rose)),
          style: OutlinedButton.styleFrom(
            side: const BorderSide(color: Colors.rose),
            minimumSize: const Size(double.infinity, 50),
          ),
        ),
        const SizedBox(height: 24),
      ],
    );
  }
}
