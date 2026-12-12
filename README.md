# Hi, I'm leepb-ai 👋

I'm a mathematics student who enjoys turning ideas from math and computer
science into small, practical software projects. I'm currently studying
Cambridge AS/A Level Computer Science.

**[Explore my portfolio →](https://leepb-ai.github.io/leepb-ai/)**

## What I'm exploring

- **Mathematics in software:** vectors, discrete math, and binary logic
- **Python:** data structures, algorithms, and backend prototypes
- **Healthcare technology:** interpretable triage concepts and communication
  workflows for low-connectivity settings

## Selected public projects

| Project | What it explores |
| --- | --- |
| [HealthComm project journal](https://github.com/leepb-ai/MIT-Transfer-Project-2026) | A learning project exploring vector representations and clinical workflow prototypes. |
| [HealthSync triage overlay](https://github.com/leepb-ai/intelligent-triage-overlay) | An experimental React interface and FastAPI backend for triage scoring concepts. |
| [HealthSync research survey](https://github.com/leepb-ai/healthsync-research) | A browser-based research questionnaire prototype. |
| [Python data structures](https://github.com/leepb-ai/python-ds-and-algorithms) | Learning exercises for caches and a min-heap. |
| [Student information survey](https://github.com/leepb-ai/student-survey) | A multi-step questionnaire with a local offline response buffer. |
| [YouTube-inspired UI](https://github.com/leepb-ai/YouTube-clone) | A small HTML, CSS, and JavaScript interface exercise. |

## How I work

I learn by building, documenting what I discover, and revisiting early designs
as my understanding improves. The healthcare-related projects are prototypes
and research exercises, not clinical tools.

## Portfolio site

The static portfolio and interactive vector playground live in [`site/`](site/).
The playground uses synthetic values in the browser; it sends no data anywhere.

Preview it locally with:

```bash
python -m http.server 8000 --directory site
```

To publish, enable **GitHub Actions** as the Pages build source in the
repository's **Settings → Pages**. The workflow in
`.github/workflows/pages.yml` deploys the `site/` directory on pushes to `main`.
