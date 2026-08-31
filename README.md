# RetinaFormer 👁️

A cutting-edge medical platform for retinal disease classification, analysis, and patient education. RetinaFormer combines high-accuracy deep learning with Explainable AI (XAI) to assist both medical professionals and patients in understanding Diabetic Retinopathy (DR).

## ✨ Features

- **Explainable AI (XAI) powered by Gemini:** Instead of generic medical jargon, the platform leverages the Google Gemini 1.5 Vision API to dynamically analyze uploaded retinal scans and provide clear, human-readable explanations of visual features (microaneurysms, hemorrhages, etc.).
- **Interactive Anatomy Explorers:** 
  - **Eye Explorer:** A stunning 3D-like, photorealistic 2D canvas visualization of the human eye, allowing users to explore how DR progresses across different ocular stages.
  - **Body Explorer:** An interactive map highlighting how diabetes and DR affect other systemic organs (kidneys, heart, brain).
- **Live Specialist Locator:** A fully integrated map utilizing the HTML5 Geolocation API to find your physical location, and querying the OpenStreetMap Overpass API to fetch real, live clinics and ophthalmologists within a 15km radius.
- **Accessible & Localized Design:**
  - High-contrast, bright "Light Theme" with beautiful glass-morphic UI components.
  - Fully internationalized (i18n) for multiple languages.
  - Interactive "Spotlight" guided tours to onboard new users.

## 🚀 Tech Stack

### Frontend
- **React.js & Vite:** Fast, modern frontend framework.
- **Vanilla CSS:** Custom design system without heavy UI libraries, utilizing CSS variables for theme management and glass-morphism.
- **Lucide React:** Beautiful, consistent iconography.
- **Leaflet & MapTiler:** For rendering the interactive map canvas.
- **OpenStreetMap Overpass API:** For querying real-world medical amenities without requiring expensive enterprise keys.
- **Gemini API:** For real-time Explainable AI text generation.

### Backend (Optional/Hybrid)
- *Demo Mode enabled by default:* The frontend intelligently falls back to the Gemini API and local simulation if the Python backend is unavailable, ensuring the app always remains functional.
- Python backend (FastAPI/PyTorch) designed for advanced quantum-enhanced or heavy deep learning inference (when configured).

## 🛠️ Getting Started

### Prerequisites
- Node.js 18+
- npm or yarn
- A Gemini API Key (for XAI generation)
- A MapTiler API Key (for the map canvas)

### Installation
1. Clone the repository
2. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```
3. Install dependencies:
   ```bash
   npm install
   ```
4. Start the development server:
   ```bash
   npm run dev
   ```

### Configuration
Update the API keys in `frontend/src/services/api.js` and `frontend/src/pages/SpecialistPage.jsx` with your own keys to fully enable real-time map fetching and AI inference.

## 📄 License
This project is for educational and research purposes. Medical decisions should always be made in consultation with a certified healthcare professional.
