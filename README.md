# Hugging Face Personal Storage Vault (Zero-Knowledge E2EE)

A modern, high-performance personal cloud storage web application powered by private **Hugging Face Datasets** as secure storage backend, featuring **Web Crypto AES-256-GCM End-to-End Encryption (E2EE)**.

![Personal Storage Architecture](https://img.shields.io/badge/Security-AES--256--GCM-indigo)
![Backend](https://img.shields.io/badge/Backend-Hugging%20Face%20Hub-yellow)
![License](https://img.shields.io/badge/License-MIT-blue)

---

## Key Features

- **🤗 Hugging Face Backend**: Uses Hugging Face Datasets repository as an unlimited cloud bucket via `@huggingface/hub` SDK.
- **🔐 Zero-Knowledge End-to-End Encryption**:
  - Files encrypted in browser with AES-256-GCM using Web Crypto API (`crypto.subtle`).
  - Key derived via PBKDF2 with SHA-256 (100,000 iterations).
  - Hugging Face servers only store encrypted binary payloads (`.enc`). Passphrase never leaves local client memory/session.
- **🖼️ Rich File Explorer & Previews**:
  - On-the-fly decryption preview for images, audio/video playback, text/code syntax highlight.
  - Category filters (Photos, Documents, Media, Code, Other).
  - Search & filter files dynamically.
  - Grid & List view options.
- **📤 Drag & Drop Upload**: Multi-file dropzone with toggle for client-side encryption.
- **✨ Sleek Dark UI**: Glassmorphism design system built with Vanilla CSS.

---

## Tech Stack & Architecture

- **Frontend**: HTML5, Vanilla JavaScript (ES Modules), Vanilla CSS
- **Bundler**: Vite
- **Storage SDK**: `@huggingface/hub`
- **Crypto**: Web Crypto API (`crypto.subtle`)
- **Testing**: Vitest

---

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- Hugging Face account with a **User Access Token** (Write permission enabled).

### Installation

1. Install project dependencies:
   ```bash
   npm install
   ```

2. Run local development server:
   ```bash
   npm run dev
   ```

3. Run automated test suite:
   ```bash
   npm test
   ```

4. Build production bundle:
   ```bash
   npm run build
   ```

---

## Usage Guide

1. Open the application in your web browser (typically `http://localhost:5173`).
2. Enter your **Hugging Face Access Token** (`hf_...`) with write permissions.
3. Enter your target dataset repository name (e.g., `username/personal-storage`). If the repository does not exist, the app will automatically create a private dataset repository for you.
4. Enter your secret **Master Vault Passphrase**.
5. Upload, download, preview, and manage your personal files with complete zero-knowledge privacy.
