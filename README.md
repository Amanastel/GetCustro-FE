# Custro Frontend

A modern, AI-powered video demo creation platform built with React, TypeScript, and Vite.

## 🚀 Features

*   **Dashboard**: Manage your AI agents and video processing pipelines.
*   **Video Editor**: Advanced segment-based video editing with AI-generated macro/micro segments.
*   **Onboarding**: Upload videos and configure AI agents.
*   **Authentication**: Secure login/signup via Supabase.
*   **Real-time Updates**: Live status tracking of video processing.
*   **Responsive Design**: Built with Tailwind CSS and shadcn/ui.

## 🛠 Tech Stack

*   **Framework**: [React](https://react.dev/) + [Vite](https://vitejs.dev/)
*   **Language**: [TypeScript](https://www.typescriptlang.org/)
*   **Styling**: [Tailwind CSS](https://tailwindcss.com/)
*   **UI Components**: [shadcn/ui](https://ui.shadcn.com/) + [Radix UI](https://www.radix-ui.com/)
*   **State Management & Data Fetching**: [React Query](https://tanstack.com/query/latest) + Context API
*   **Authentication**: [Supabase](https://supabase.com/)
*   **Icons**: [Lucide React](https://lucide.dev/)

## 📦 Prerequisites

Ensure you have the following installed:

*   [Node.js](https://nodejs.org/) (v18 or higher recommended)
*   [npm](https://www.npmjs.com/) (or yarn/pnpm)

## ⚙️ Installation

1.  **Clone the repository:**

    ```bash
    git clone https://github.com/your-org/getcustro_frontend.git
    cd getcustro_frontend
    ```

2.  **Install dependencies:**

    ```bash
    npm install
    # or
    yarn install
    # or
    pnpm install
    ```

3.  **Configure Environment Variables:**

    Create a `.env` file in the root directory (or copy `.env.example` if available). Add the following keys:

    ```env
    VITE_SUPABASE_PROJECT_ID="your_supabase_project_id"
    VITE_SUPABASE_PUBLISHABLE_KEY="your_supabase_anon_key"
    VITE_SUPABASE_URL="your_supabase_url"
    VITE_API_BASE_URL="your_backend_api_url"
    ```

    > **Note:** The `VITE_API_BASE_URL` should point to your backend service (e.g., `https://backend-service-....run.app/api`).

## ▶️ Running Locally

Start the development server:

```bash
npm run dev
```

Open [http://localhost:8080](http://localhost:8080) (or the port shown in your terminal) to view it in the browser.

## 🏗 Building for Production

To create a production build:

```bash
npm run build
```

The output will be in the `dist/` directory, ready for deployment.

## 🧪 Linting

To check for linting errors:

```bash
npm run lint
```

## 📂 Project Structure

```
src/
├── components/     # Reusable UI components
│   ├── ui/         # Base UI components (buttons, inputs, etc.)
│   ├── editor/     # Video editor specific components
│   └── ...
├── lib/            # Utilities and helpers (api client, utils)
├── pages/          # Application routes/pages (Dashboard, Editor, etc.)
├── services/       # API integration services (onboarding.ts, etc.)
├── App.tsx         # Main application component & router setup
└── main.tsx        # Entry point
```

## 🤝 Contributing

1.  Fork the repository.
2.  Create a feature branch (`git checkout -b feature/amazing-feature`).
3.  Commit your changes (`git commit -m 'Add amazing feature'`).
4.  Push to the branch (`git push origin feature/amazing-feature`).
5.  Open a Pull Request.

## 📄 License

[MIT](LICENSE)
