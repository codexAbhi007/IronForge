<p align="center">
  <img src="public/assets/starke_logo.png" width="100" alt="Stärke Logo" />
</p>

<h1 align="center">Stärke (v0) 🏋️‍♂️⚡</h1>

<p align="center">
  <em>High-Performance, Local-First Strength Training, Gym Gate Attendance & Nutrition Ecosystem</em><br>
  <strong>»Stärke«</strong> — <em>The German word for Strength, Resilience, and Pure Power.</em>
</p>

<p align="center">
  <a href="https://nextjs.org/"><img src="https://img.shields.io/badge/Next.js-16.3.3-black?style=flat-square&logo=next.js" alt="Next.js" /></a>
  <a href="https://react.dev/"><img src="https://img.shields.io/badge/React-19.2.8-blue?style=flat-square&logo=react" alt="React" /></a>
  <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-5.0-blue?style=flat-square&logo=typescript" alt="TypeScript" /></a>
  <a href="https://tailwindcss.com/"><img src="https://img.shields.io/badge/Tailwind_CSS-v4-38B2AC?style=flat-square&logo=tailwind-css" alt="Tailwind CSS" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-green?style=flat-square" alt="License" /></a>
  <img src="https://img.shields.io/badge/Version-0.1.0--v0-orange?style=flat-square" alt="Version" />
</p>

---

## 📌 Table of Contents
- [About Stärke](#-about-stärke)
- [Key Features](#-key-features)
- [Application Flow & Athlete Journey](#-application-flow--athlete-journey)
- [Complete Tech Stack](#-complete-tech-stack)
- [Project Architecture & Structure](#-project-architecture--structure)
- [Getting Started & Installation](#-getting-started--installation)
- [Available Scripts](#-available-scripts)
- [Data Sovereignty & Privacy](#-data-sovereignty--privacy)
- [License](#-license)

---

## 📖 About Stärke

**Stärke** (*pronounced /'ʃtɛʁkə/*, meaning **"Strength"** in German) is an all-in-one, modern fitness ecosystem built for dedicated athletes, gym-goers, and bodybuilders. It merges **gym QR gate attendance verification**, **interactive live workout routine progression**, **macro and calorie tracking**, **body composition analytics**, and **an 870+ movement exercise library** into a seamless, distraction-free, local-first web application.

Designed with maximum performance and data sovereignty in mind, all workouts, body metrics, nutrition logs, and routine splits are stored securely in local browser storage, ensuring instant loading times, full offline capability, and zero cloud dependency.

---

## 🚀 Key Features

### 1. 🚪 Gym QR Gate Attendance & Session Tracking
- **Multi-Method QR Scanning**:
  - 📷 **Live Camera Stream**: Instant camera viewfinder scanning powered by `html5-qrcode`.
  - 🖼️ **Image / Screenshot Upload**: Upload saved gym QR codes or photo gallery screenshots with automatic image decoding powered by `jsQR`.
  - ⌨️ **Manual Code Fallback**: Manually enter gate tokens or gym check-in codes.
- **Automated Duration Calculation**: Accurately records check-in and check-out timestamps down to the second, calculating workout duration automatically.
- **Attendance-Only Gate Sessions**: Automatically logs gym presence even if no individual sets were recorded that day.
- **Real-Time Elapsed Timer**: Dashboard showcases live workout duration (`⏱️ Xm elapsed`) with pulsing status indicators.

### 2. ⚡ Live Interactive Routine Flow
- **Current Target Movement Focus**: When checked in, the dashboard dynamically surfaces the exact current routine exercise (e.g. *Goblet Squat*), its target muscle group, machine indicator, and step index (`Exercise 1 of 5`).
- **Load Mode Selector**: Switch seamlessly between standard dumbbell/barbell weights (`Weight (kg / lbs)`) and pin selector numbers (`Pin #`) for cable & selectorized machines.
- **Live In-Place Sets Table**:
  - Edit weights, pins, target reps, and set types (Normal, Warmup, Drop Set, Failure) right on the dashboard.
  - **Auto-Cascade Input**: Updating a load or rep count automatically cascades forward to subsequent sets for rapid data entry.
  - **Set Completion Toggles**: Tap set numbers (`[✓]` / `[1]`) to mark sets complete or review previous loads.
- **One-Click Progression**: Click `[✓ Complete {Exercise Name} & Next Exercise]` to save sets to your active session and smoothly transition to the next exercise without page reloads.
- **Up Next Preview**: Visual banner displaying upcoming routine exercises and their prescribed sets (`Next up: Leg Extensions (3 sets)`).

### 3. 📋 Custom Training Routine Builder & Splits
- **Multi-Day Split Builder**: Build Push/Pull/Legs, Upper/Lower, Arnold Split, or Custom 3–7 day training schedules.
- **Exercise Configuration**: Prescribe target weights, machine pins, target reps, warmup sets, rest intervals, and target RPE.
- **Weekly Schedule Mapping**: Assign routine days across the 7-day calendar (Monday–Sunday or Sunday–Saturday).

### 4. 🏋️‍♂️ Comprehensive Workout Logger
- **Session Editor**: Log exercises, supersets, rest intervals, notes, and individual set completion states.
- **Rest Interval Countdown**: Visual and optional audio countdown timers between sets.
- **Volume & Tonnage Metrics**: Real-time volume calculation for every movement and total session tonnage.

### 5. 📚 870+ Movement Exercise Library
- **Categorized Exercise Database**: Preloaded with 870+ movements spanning Barbell, Dumbbell, Cable, Machine, Kettlebell, Bodyweight, and Cardio.
- **Detailed Movement Instructions**: Includes primary and secondary muscle targeting, equipment classifications, and execution tips.
- **Custom Exercise Creator**: Add personal movements with custom muscle focus, equipment tags, and instructions.

### 6. 🥗 Daily Food & Macro Tracker
- **Calorie & Macro Goals**: Track daily calories against target goals alongside macronutrient breakdowns (Protein, Carbohydrates, Fat).
- **Meal Classification**: Organize food logs into Breakfast, Lunch, Dinner, Snacks, and Pre/Post-workout meals.
- **Saved Foods Database**: Save frequently eaten meals and ingredients for instant 1-tap logging.

### 7. 📊 Deep Body Analytics & Composition
- **Weight Tracking Curves**: Monitor body weight trends over time with visual progress indicators toward goal weight.
- **Body Composition Estimation**:
  - US Navy Body Fat % Formula (Neck, Waist, Hip measurements).
  - 3-Site / 7-Site Skinfold Caliper calculations.
  - Lean Body Mass (LBM), Fat Mass, and BMI breakdown.
- **Training Time Analytics**: Weekly, monthly, and all-time total training hours visualized with Recharts bar graphs.
- **Activity Heatmap**: GitHub-style activity contribution calendar highlighting workout consistency.
- **PDF & Data Export**: Export workout history and analytics to formatted PDF reports via `jspdf`, or export/import full JSON state backups.

### 8. 👟 Daily Step Tracker
- Fast step logging modal with daily goal completion percentage bars.

### 9. 🎨 Minimalist, Focused Experience
- Dark-mode first sleek aesthetic with responsive desktop sidebar and mobile bottom navigation.
- Clean, minimal 404 Not Found and Error Boundary interfaces with direct fallback routing.

---

## 🔄 Application Flow & Athlete Journey

```mermaid
flowchart TD
    A[Athlete Opens Stärke] --> B{Profile Set Up?}
    B -->|No| C[Onboarding Wizard: Profile, Goals, Units & QR Codes]
    B -->|Yes| D[Dashboard Overview]
    C --> D

    D --> E{Action}
    E -->|Check-In| F[Scan Gym Entry QR Code]
    E -->|Direct Log| G[Open Workout Logger Modal]
    E -->|Explore| H[Navigate: Workouts, Routines, Exercises, Nutrition, Analytics]

    F --> I[Active Session Banner Activated]
    I --> J[Preload Scheduled Routine Exercises]
    J --> K[Interactive Current Exercise Card]
    K --> L[Log Live Sets / Auto-cascade Inputs]
    L --> M[Click 'Complete & Next Exercise']
    M --> N{More Exercises?}
    N -->|Yes| K
    N -->|No| O[Routine Complete Banner]

    O --> P[Scan Gym Exit QR Code]
    I --> P
    P --> Q[Calculate Exact Session Duration & Persist to Workouts]
    Q --> R[Update Activity Heatmap & Training Time Charts]
```

---

## 🛠️ Complete Tech Stack

| Layer | Technologies |
|---|---|
| **Framework** | [Next.js 16.3.3](https://nextjs.org/) (App Router, Turbopack) |
| **UI Library** | [React 19.2.8](https://react.dev/) |
| **Language** | [TypeScript 5](https://www.typescriptlang.org/) |
| **Styling** | [Tailwind CSS v4](https://tailwindcss.com/), PostCSS 4, `tw-animate-css` |
| **Component Primitives** | Base UI (`@base-ui/react`), Shadcn UI, Class Variance Authority (`cva`), `clsx`, `tailwind-merge` |
| **Icons** | [Lucide React](https://lucide.dev/), [Phosphor Icons](https://phosphoricons.com/) |
| **QR Code Engine** | [`html5-qrcode`](https://www.npmjs.com/package/html5-qrcode) (Camera scanner) & [`jsqr`](https://www.npmjs.com/package/jsqr) (Image file decoder) |
| **Data Visualization** | [Recharts 3.10.1](https://recharts.org/) |
| **PDF Generation** | [jsPDF 4.2.1](https://www.npmjs.com/package/jspdf) |
| **Dates & Scheduling** | [`date-fns 4.4.0`](https://date-fns.org/), [`react-day-picker 10.0.1`](https://react-day-picker.js.org/) |
| **Notifications** | [Sonner 2.0.8](https://sonner.emilkowal.ski/) |
| **Theme System** | `next-themes` (Dark/Light mode support) |

---

## 📂 Project Architecture & Structure

```
starke/
├── src/
│   ├── app/                          # Next.js App Router root
│   │   ├── error.tsx                 # Minimal error fallback boundary
│   │   ├── global-error.tsx          # Root global error handler
│   │   ├── layout.tsx                # Root layout, fonts, SEO & metadata
│   │   ├── not-found.tsx             # Minimal 404 page
│   │   └── page.tsx                  # Root application entry router
│   ├── components/
│   │   ├── dashboard/                # Main feature views & modals
│   │   │   ├── activity-heatmap.tsx  # GitHub-style training frequency heatmap
│   │   │   ├── analysis-view.tsx     # Deep charts, body composition & PDF export
│   │   │   ├── app-sidebar.tsx       # Collapsible navigation sidebar & brand header
│   │   │   ├── dashboard-overview.tsx# Live active session tracker, metrics & routine flow
│   │   │   ├── exercise-database-view.tsx # Searchable 870+ movements catalog
│   │   │   ├── exercise-details-dialog.tsx# Movement execution & instruction modal
│   │   │   ├── food-log-view.tsx     # Calorie & macro tracking view
│   │   │   ├── new-exercise-dialog.tsx # Custom movement creator modal
│   │   │   ├── new-workout-dialog.tsx # Comprehensive workout logger & set editor
│   │   │   ├── profile-settings-view.tsx # User settings, QR code config & backup
│   │   │   ├── qr-scanner-modal.tsx  # Multi-mode gate QR scanner (Camera/Upload/Code)
│   │   │   ├── routine-editor-dialog.tsx # Multi-day split designer modal
│   │   │   ├── routines-view.tsx     # Routine split list & calendar manager
│   │   │   ├── saved-foods-dialog.tsx # Quick-add food catalog modal
│   │   │   ├── step-log-dialog.tsx   # Daily step logging modal
│   │   │   └── workouts-view.tsx     # Workout session history & filters
│   │   └── ui/                       # Reusable UI primitives (buttons, cards, dialogs, badges)
│   ├── hooks/
│   │   ├── use-starke.tsx            # Primary Stärke state and reactivity hook
│   │   └── use-mobile.ts             # Responsive viewport observer
│   ├── lib/
│   │   ├── body-metrics-math.ts      # Navy body fat, Caliper formulas & BMI calculators
│   │   ├── constants.ts              # App name, storage keys, muscle groups & presets
│   │   ├── default-exercises.ts      # 870+ movement default dataset
│   │   ├── storage.ts                # Local storage adapter & JSON export/import
│   │   ├── types.ts                  # Domain models & TypeScript interfaces
│   │   └── utils.ts                  # Classnames merger & date formatting utilities
│   └── onboarding/
│       └── onboarding-flow.tsx       # Athlete setup wizard
├── public/                           # Static assets, icons & graphics
├── package.json                      # Project dependencies & scripts
├── tsconfig.json                     # TypeScript strict configuration
└── LICENSE                           # MIT License
```

---

## 💻 Getting Started & Installation

### Prerequisites
- **Node.js**: `v20.x` or higher (Node.js 22 LTS recommended)
- **Package Manager**: `npm`, `pnpm`, `yarn`, or `bun`

### Installation Steps

1. **Clone the repository**:
   ```bash
   git clone https://github.com/your-username/starke.git
   cd starke
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Start the local development server**:
   ```bash
   npm run dev
   ```

4. **Open in browser**:
   Navigate to [http://localhost:3000](http://localhost:3000) to begin using Stärke.

---

## 📜 Available Scripts

In the project directory, you can run:

- `npm run dev`: Starts the Next.js development server with Turbopack fast refresh.
- `npm run build`: Compiles and builds the application for production with full type checking.
- `npm run start`: Runs the built production application.
- `npm run lint`: Runs ESLint across all TypeScript and React source files.

---

## 🔒 Data Sovereignty & Privacy

- **100% Client-Side**: All data (workouts, routines, nutrition logs, body metrics, and QR configuration) is stored directly in your browser's `localStorage`.
- **No Cloud Dependency**: No telemetry tracking, no third-party database dependencies, and complete offline capability.
- **Data Portability**: Easily backup your entire profile to a single `.json` file and restore it on any device via **Settings -> Export / Import Backup**.

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](./LICENSE) file for complete details.

---

<p align="center">
  Built with dedication for athletes and fitness enthusiasts worldwide. Stärke — Forged in Strength. ⚡💪
</p>
