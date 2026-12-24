# Rush Hour Café

A game-like simulation that teaches how busy websites stay up. You run a café: choose how people line up, then watch who gets served and who gives up. Every rule in the café is a real technique for handling web traffic.

**Try it:** https://souplabs.github.io/rush-hour-cafe/

![Customers lining up at four baristas in Rush Hour Café](docs/screenshot.png)

| In the café | On the internet |
| --- | --- |
| Barista | Server |
| Customer | Request |
| Host choosing a line | Load balancer |
| Giving up after 25 seconds | Timeout |
| Noticing who is on break | Health check |
| Coming back to try again | Retry |
| Turning people away at the door | Load shedding |

## What it shows

Each number is the average of 40 simulated days. Run `npm run compare` to reproduce them.

| Seating plan | Real name | Served, normal day | Served, with a slow trainee |
| --- | --- | --- | --- |
| Anywhere | Random | 92% | 87% |
| Take turns | Round robin | 96% | 91% |
| Peek at two | Power of two choices | 97% | 94% |
| Shortest line | Least connections | 98% | 97% |
| One big line | Shared queue | 99% | 99% |

- **Looking at only two lines gets most of the benefit of looking at all of them.** That matters when there are thousands of servers and checking every one is slow.
- **The plan matters most when workers are uneven.** The trainee day has fewer customers, yet "Take turns" still drops five points, while one shared line drops none.
- **No plan fixes an overload.** In the "Too many people" scenario all five serve 90 to 92%. You need more staff or fewer customers.

## Design choices

**A fair comparison.** All the customers for a day are created before it starts, from a seed. Every plan faces the same people at the same moments, so differences come from the plan and not from luck. The host's random choices use a separate generator for the same reason.

**The simulation doesn't know about the screen.** [`src/cafe.js`](src/cafe.js) moves in steps of a tenth of a second and never touches the page. The animation, the comparison table, the terminal command and the tests all use the same code.

**Plans are small and swappable.** Each one in [`src/plans.js`](src/plans.js) is a single function that picks a line. Adding your own takes about five lines.

## Run it yourself

You need Node 20 or newer. There is nothing to install.

```sh
npm test         # run the tests
npm run compare  # print results for every scenario
npm start        # open http://localhost:8000 (uses Python)
```

## Limits

Average wait only counts people who were served, so read it next to the share served. A plan that loses its slowest customers can look fast. Real load balancers also deal with network delay and out-of-date information, which this leaves out.

Built with help from an AI coding assistant (Claude). MIT licensed.
