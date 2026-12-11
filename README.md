# Jeyhun Eyvazov - Personal Portfolio

A responsive personal portfolio introducing Jeyhun, sharing an interactive profile, and showcasing projects. The static site is designed for GitHub Pages and uses no frameworks.

**Live site:** [https://Ceyhun-Eyvazov.github.io](https://Ceyhun-Eyvazov.github.io)

## Pages and features

- **Home (`index.html`)** — Profile introduction, animated typing subtitle, portrait, and links to the About and Projects pages.
- **About (`about.html`)** — A five-level journey that reveals my profile as I advance: open a door, answer a quiz, solve three logic-gate puzzles, collect timed knowledge orbs, and take penalty shots. Progress and XP are saved in the browser. Includes locked level nodes, a growing profile panel, confetti on completion, keyboard-friendly controls, and a full-profile option.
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

This portfolio was built with assistance from an AI agent for the SITE 1101 course.
