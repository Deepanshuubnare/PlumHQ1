# HealthCurator.ai - AI-Based Health News Curator

**HealthCurator.ai** is an intelligent mobile-first web application that transforms complex, jargon-heavy health news into simple, digestible daily feeds. It leverages **Google's Gemini 2.5 Flash** model to auto-summarize articles into a "TL;DR" format and simplifies technical medical text into easy-to-read language.

---

## 🚀 1. Project Setup & Demo

### **Prerequisites**
* **Node.js** (v14 or higher)
* **Gemini API Key** (Get one for free at [Google AI Studio](https://aistudio.google.com/app/apikey))

### **Installation**
1.  **Clone the repository:**
    ```bash
    git clone <your-repo-url>
    cd health-news-curator
    ```

2.  **Install dependencies:**
    This project uses `lucide-react` for icons.
    ```bash
    npm install
    npm install lucide-react
    ```

3.  **Tailwind CSS Setup:**
    If Tailwind is not already configured in your environment:
    ```bash
    npm install -D tailwindcss postcss autoprefixer
    npx tailwindcss init -p
    ```
    *Ensure your `tailwind.config.js` includes your file paths (e.g., `./src/**/*.{js,jsx}`).*

### **Running Locally**
Start the development server:
```bash
npm start
