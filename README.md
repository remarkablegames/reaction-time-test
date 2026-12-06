<p align="center">
  <img src="public/cover.jpeg" width="600" alt="Reaction Time Test">
</p>

# Reaction Time Test

[![build](https://github.com/remarkablegames/reaction-time-test/actions/workflows/build.yml/badge.svg)](https://github.com/remarkablegames/reaction-time-test/actions/workflows/build.yml)
[![test](https://github.com/remarkablegames/reaction-time-test/actions/workflows/test.yml/badge.svg)](https://github.com/remarkablegames/reaction-time-test/actions/workflows/test.yml)
[![codecov](https://codecov.io/gh/remarkablegames/reaction-time-test/graph/badge.svg?token=7T0D1tVhbg)](https://codecov.io/gh/remarkablegames/reaction-time-test)

⏱️ **Reaction Time Test** measures how fast you react. Wait for the board to turn green, then click as fast as you can.

Play in your browser:

- [Wavedash](https://wavedash.com/games/reaction-time-test)
- [remarkablegames](https://remarkablegames.org/reaction-time-test/)

Read the [blog post](https://remarkablegames.org/posts/reaction-time-test/).

## How to Play

1. Click or tap the board to start a round.
2. Wait for the board to turn green.
3. Click or tap as soon as it does.
4. Click or tap again to retry. Clicking or tapping too early ends the round as too soon.

> [!NOTE]
> Reaction time ratings include rough comparisons with typical results by age. They're just for fun, not a scientific assessment.

## Features

- **Light/dark mode:** Adapts to your system color scheme.
- **Personal best:** Saves your fastest time.
- **Responsive:** Plays on desktop and mobile.

## Prerequisites

[nvm](https://github.com/nvm-sh/nvm#installing-and-updating):

```sh
brew install nvm
```

## Install

Clone the repository:

```sh
git clone https://github.com/remarkablegames/reaction-time-test.git
cd reaction-time-test
```

Install the dependencies:

```sh
npm install
```

## Available Scripts

In the project directory, you can run:

### `npm start`

Runs the game in development mode.

Open [http://127.0.0.1:5173](http://127.0.0.1:5173) to view it in the browser.

The page will reload if you make edits.

You will also see any errors in the console.

### `npm run build`

Builds the game for production to the `dist` folder.

It correctly bundles in production mode and optimizes the build for the best performance.

The build is minified and the filenames include the hashes.

Your game is ready to be deployed!

### `npm run lint`

Checks the code quality.

### `npm run lint:tsc`

Checks for type errors.

### `npm test`

Runs the tests.

## License

[MIT](LICENSE)
