# DebugLab

DebugLab is my CS6460 project. It's a practice site for first year students who know basic JavaScript but usually fix bugs by changing things until the code works. Each scenario is a bug ticket and you go through it step by step: notice what's wrong, find evidence in the code and logs, name the cause, test a fix and then explain it.

## What's in it

- A short pre-test (3 questions, not graded)
- Scenario 1: The missing senior discount
- Scenario 2: The 929% battery
- Scenario 3: The empty product list
- A final challenge
- A results page

Support goes down as you go. Scenario 1 has tips and multiple choice fixes. Scenarios 2 and 3 have you edit the buggy line and run it against test cases. The final challenge gives you one try per question.

## Running it

Open the live site here: https://ragadalh.github.io/debuglab/

To run it on your own computer, open a terminal in this folder and run:

    python3 -m http.server 8000

Then go to http://localhost:8000

## Notes

- It needs an internet connection since React is loaded from a CDN.
- It works best on a laptop or desktop screen.
- Progress is saved in your browser's local storage. Nothing is sent anywhere.
