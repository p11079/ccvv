# Council 🏛️

Council is a private, atmospheric decision-support mobile application designed to help people make safer, highly reflective choices when they feel unsure, isolated, or embarrassed to ask others.

By exploring four opposing facets of a dilemma (**Logic**, **Risk**, **Human**, and **Growth**) and synthesizing a single **Grounded Verdict** using Google's Gemini AI, Council dismantles cognitive blind spots and anchors decision makers in clarity.

---

## Repository Structure

```
├── /backend            # Python FastAPI backend service
│   ├── main.py         # Main entry controller
│   ├── models.py       # SQLAlchemy relational schema (PostgreSQL)
│   └── schemas.py      # Pydantic data contract validation
├── /flutter            # Android-first Flutter mobile client
│   └── lib
│       └── main.dart   # Polished theme and 8-screen navigation stack
├── /src                # Interactive full-stack Node.js Simulator frontend
│   ├── App.tsx         # Mobile frame layout simulating the Android build
│   └── types.ts        # TypeScript declarations
├── server.ts           # Full-stack Node.js Express server with live Gemini
├── package.json        # Simulator pipeline dependencies
└── metadata.json       # Applet metadata
```

---

## 🛠️ Production Stack Deployment

### 1. Python FastAPI Backend Services (`/backend`)

The Python FastAPI backend uses PostgreSQL to securely save decisions, feedback records, and user authentication tables.

#### Pre-requisites
- Python 3.10+
- PostgreSQL Server instance
- Google Gemini API Key

#### Installation
1. Navigate into the backend directory:
   ```bash
   cd backend
   ```
2. Setup virtual environment:
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```
3. Install Python dependencies:
   ```bash
   pip install fastapi uvicorn sqlalchemy psycopg2-binary pydantic google-genai google-auth
   ```
4. Configure environment variables (`.env`):
   ```env
   DATABASE_URL=postgresql://user:password@localhost:5432/council_db
   GEMINI_API_KEY=your_gemini_api_key_here
   GOOGLE_CLIENT_ID=your_google_oauth_client_id_here
   ```
5. Launch FastAPI development server:
   ```bash
   uvicorn main:app --host 0.0.0.0 --port 8000 --reload
   ```

---

### 2. Flutter Android/iOS Mobile App (`/flutter`)

The Flutter codebase provides a quiet, dark forest/charcoal visual system, custom typography hierarchy, state controllers, and native network hooks pointing to the FastAPI backend.

#### Pre-requisites
- Flutter SDK (v3.0.0+)
- Android Studio / VS Code

#### Installation & Setup
1. Navigate into the flutter directory:
   ```bash
   cd flutter
   ```
2. Get Flutter pub dependencies:
   ```bash
   flutter pub get
   ```
3. Verify assets and Google fonts integration are imported in `pubspec.yaml` (Libre Caslon Text and Manrope).
4. Build or launch the app on your connected Android emulator:
   ```bash
   flutter run
   ```

---

## 💻 Web Interactive Simulator (`/` and `/src`)

To let you preview and interact with the full Council workflow directly inside your browser:
1. We've built a high-fidelity **interactive mobile simulator** right here using **React 18, Vite, and Tailwind CSS**.
2. It talks to a local Express server (`server.ts`) which proxy-calls the Gemini API on the server-side to resolve real-time questions, save local history, and record helpfulness feedback!

To run this sandbox developer environment locally:
```bash
npm install
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) to step inside the Council.
