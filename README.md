# Jeyhun Eyvazov - Personal Portfolio

A responsive personal portfolio introducing Jeyhun, sharing an interactive profile, and showcasing projects. The static site is designed for GitHub Pages and uses no frameworks.

**Live site:** [https://Ceyhun-Eyvazov.github.io](https://Ceyhun-Eyvazov.github.io)

## Pages and features

- **Home (`index.html`)** — Profile introduction, animated typing subtitle, portrait, and links to the About and Projects pages.
- **About (`about.html`)** — “Ceyhun's Sky Islands: Jump Through My Story,” a canvas platform game with hand-drawn sky islands, double-jump and dash controls, checkpoints, moving and spring clouds, collectible stars, a secret island, and an animated night-to-sunrise ending. Discoveries, stars, and achievements save in the browser. The game includes keyboard and touch controls, pause and sound settings, a tutorial, and an accessible Quick View of the full profile.
- **Projects (`projects.html`)** — Responsive project cards with tag filters. Video modals load YouTube embeds only when opened and remove them when closed.

All pages share a responsive navigation bar and footer.

## Project structure

```text
.
|-- index.html
|-- about.html
|-- projects.html
|-- README.md
|-- .gitignore
`-- assets/
    |-- css/
    |   |-- base.css
    |   |-- layout.css
    |   |-- home.css
    |   |-- about.css
    |   `-- projects.css
    |-- js/
    |   |-- main.js
    |   |-- about-data.js
    |   |-- about-physics.js
    |   |-- about-renderer.js
    |   |-- about-audio.js
    |   |-- about-storage.js
    |   |-- about-ui.js
    |   |-- about-loop.js
    |   |-- about-game.js
    |   |-- projects-data.js
    |   `-- projects.js
    `-- images/
        |-- pp.jpeg
        `-- .gitkeep
```

## Technologies

- HTML5
- CSS3
- Vanilla JavaScript
- GitHub Pages for hosting

## Run locally

1. Open this project folder in Visual Studio Code.
2. Install the **Live Server** extension if it is not already installed.
3. Right-click `index.html` and select **Open with Live Server**.

Live Server opens the site in your browser and refreshes it as you edit files. No package installation or build step is required.

## Coursework note

This portfolio was developed with AI-agent assistance for the SITE 1101 course. The student supplied the portfolio requirements and personal profile information, reviewed the implementation, and is responsible for checking that the submitted work meets course expectations.
