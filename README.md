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
  - Key derived via PBKDF2 with SHA-256 (210,000 iterations - OWASP/NIST standard).
  - Hugging Face servers only store encrypted binary payloads (`.enc`). Passphrase never leaves local client memory.
- **📊 Real-time Upload Progress Tray & Cancellation**:
  - Floating bottom-right tray showing live upload percentage, transfer speed (KB/s, MB/s), remaining ETA time per file and batch progress bar.
  - **🚫 Transfer Cancellation**: Cancel active uploads mid-flight per file (`🚫`) or abort entire batch (`Cancel All`) via `AbortController` signal integration.
- **📁 Folder Navigation & Hierarchy**:
  - Create nested directories and navigate via path breadcrumbs (`Home / Documents / Work`).
  - Folder context menu options: Open folder, Move folder (and contents) to Trash, Restore folder, Delete folder permanently.
  - **⚡ Single-Commit Atomic Batch Operations**: Moving folders, restoring folders, bulk file trashing, and emptying recycle bin execute in a **single atomic Git commit** to Hugging Face Hub instead of sequential individual file commits, making batch actions instant.
- **📥 Global Drag-and-Drop**:
  - Drag files anywhere over the window to activate full-viewport drop overlay.
- **🖼️ Unified Folders Grid & Files List Explorer**:
  - Folders automatically displayed in clean Grid view at top; Files displayed in structured List view below.
  - On-the-fly decryption preview for images, audio/video playback, text/code syntax highlight.
  - Right-click context menu and action button (Preview, Download, Copy Hugging Face link, Star, Delete).
  - Multi-select checkboxes for bulk operations (Bulk Delete, Bulk Star).
  - Storage analytics breakdown in sidebar (Images %, Docs %, Media %, Code %).
  - Starred/Favorite files filter category.
- **🗑️ Client-Side Recycle Bin**:
  - Soft-delete files into `.trash/` bucket prefix. View, restore to original paths, or empty trash permanently.
- **⚙️ Environment Configuration**:
  - Auto-login support via `.env` file (`VITE_HF_ACCESS_TOKEN`, `VITE_HF_REPO_NAME`). Passphrase managed securely in browser session memory.



---

## Tech Stack & Architecture

- **Frontend**: HTML5, Vanilla JavaScript (ES Modules), Vanilla CSS
- **Bundler**: Vite
- **Storage SDK**: `@huggingface/hub`
- **Crypto**: Web Crypto API (`crypto.subtle`)
- **Testing**: Node Test Runner

---

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- Hugging Face account with a **User Access Token** (Write permission enabled).

### Installation & Execution

1. Install project dependencies:
   ```bash
   npm install
   ```

2. Run local development server:
   ```bash
   npm run dev
   ```

3. Run automated unit test suite:
   ```bash
   npm test
   ```

4. Run automated E2E browser test suite:
   ```bash
   node tests/e2e_browser_test.js
   ```

5. Build production bundle:
   ```bash
   npm run build
   ```
