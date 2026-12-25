# Contributing to Tabquest

We welcome contributions from the open-source community! Whether you want to fix a bug, improve documentation, or propose a new feature, here is how you can help.

## Development Setup

### Prerequisites
- Node.js >= 22.18
- [pnpm](https://pnpm.io/installation) >= 10

### Getting Started

1. **Fork the repository** on GitHub.
2. **Clone your fork** locally: 
   ```bash
   git clone https://github.com/your-username/tabquest.git
   cd tabquest
   ```
3. **Install dependencies**:
   ```bash
   pnpm install
   ```
4. **Run the extension in development mode**:
   ```bash
   pnpm dev
   ```

### Making Changes
1. **Create a new branch** for your feature or bugfix: `git checkout -b feature-name`
2. **Make your changes.** [AGENT.md](AGENT.md) explains where code goes and the rules for data and naming. [DESIGN.md](DESIGN.md) explains the look.
3. **Check them** with `pnpm check`, and `pnpm build:chrome && pnpm e2e` if you changed how something works. `pnpm format` fixes formatting for you.
4. **Commit** with a [Conventional Commits](https://www.conventionalcommits.org) message, such as `fix: keep the list open`. Hooks check the message, the format and the lint rules.
5. **Push to your fork** and submit a **Pull Request** to the `main` branch.

### Backend Contributions
Since this is an open-source project, our backend components are also public. The **Weather API** is hosted on Val Town and can be viewed/contributed to here:
- [TabQuest Weather API on Val Town](https://www.val.town/x/TabQuest/weatherAPI)

Please make sure you are not committing any sensitive API keys or personal data.

