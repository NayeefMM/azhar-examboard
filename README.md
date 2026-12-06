# Azhar Exam Board — Question Paper Management & Proofreading Portal

A responsive, mobile- and desktop-friendly web application for **Azhar Exam Board** supporting structured question paper typing, multilingual RTL/LTR scripts, HoD proofreading workflows, role-based permissions, live exam sheet previews, and PDF / DOCX / DOC export.

## Features
- **Multilingual & Script Support (UI + Content):** English (`LTR`), Malayalam (`LTR`), Arabic (`RTL`), and Urdu (`RTL`) with Google Fonts (`Amiri`, `Noto Nastaliq Urdu`, `Noto Sans Malayalam`, `Plus Jakarta Sans`, `Source Serif 4`) and generous line-height so diacritics and conjuncts never clip.
- **Role-Based Dashboards:**
  - **Teacher (Faculty):** View assigned subjects, author structured papers, edit Draft/Needs Revision entries, and submit for proofreading.
  - **HoD (Head of Department):** Review department papers, edit/flag questions, add proofreading comments, approve, or return for revision.
  - **Admin (Exam Controller):** Full paper access across departments, User/Department/Subject management, and PDF / `.DOCX` / `.DOC` export.
- **Structured Question Paper Builder:** Rich formatting (`B`, `I`, `U`, lists, subscript/superscript, inline RTL/LTR spans), section reordering, sub-questions, auto-calculated marks, per-question proofreading flags, and live split/preview mode.

## Running Locally
1. **With JSON Server Persistence (Java 11+):**
   ```powershell
   cd C:\Users\media\.gemini\antigravity\scratch\azhar-exam-board
   java server/AzharServer.java 8080
   ```
   Then open `http://127.0.0.1:8080` in your browser. Data persists to `data/db.json` and browser `localStorage`.
2. **Static / Direct:** Open `index.html` directly in Chrome/Edge or serve with any static HTTP server (`jwebserver -p 8080`).

## Demo Accounts
- **Admin:** `admin@azharboard.edu` / `admin123`
- **HoD (Arabic & Islamic Studies):** `hod.arabic@azharboard.edu` / `hod123`
- **HoD (Languages & Humanities):** `hod.lang@azharboard.edu` / `hod123`
- **Teacher (Arabic & Urdu):** `ahmad@azharboard.edu` / `teacher123`
- **Teacher (English):** `aisha@azharboard.edu` / `teacher123`
- **Teacher (Malayalam):** `zainab@azharboard.edu` / `teacher123`
