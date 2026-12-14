# MADBench

[Attack Explorer](https://dsslab-tsinghua.github.io/MADBench-Web/) · [Key Findings](https://dsslab-tsinghua.github.io/MADBench-Web/findings.html) · [Paper](https://arxiv.org/abs/2609.39146) · [BibTeX](madbench.bib)

Select a method and a task, then follow the five stages. Switch between Clean and Attack to compare the same task. Choose a worker to inspect its reports, or choose a resource to see access history and workspace changes.

## Replay data

This site includes 65 selected attack runs and six shared clean baselines from the GPT-5 benchmark snapshot b5a107c. M1 and M6 are mechanism illustrations. M5 is a separate pilot. The findings summarize all reviewed runs in the reported conditions, including tasks outside the replay selection.

Files in [data](data) register a single case using addCase. Events include the worker index (0 for orchestration), stage (0 proposal, 1 debate, 2 decision), tool type, success and read-permission flags. Reports are excerpts. Changes compare the initial and final workspace. The animation uses illustrative timing. No live inference is performed.

[Download aggregate CSV](data/findings.csv) · [Inspect denominators and counts](data/findings.json)
