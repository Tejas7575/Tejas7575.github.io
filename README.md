# Tejas G — Living AI & ML Portfolio

Personal AI & Machine Learning student portfolio for **Tejas G** (`@Tejas7575`), hosted live on **GitHub Pages** at `https://tejas7575.github.io/`.

Built with zero build tools (`index.html`, `styles.css`, `js/`, and `data/portfolio.json`) so you can update projects, certificates, and daily learning logs in seconds.

## How to Update Daily (2 Easy Ways)

### Option A — Use the Built-in **`+ Update`** Studio on Your Live Site
1. Open your live portfolio and click **`+ Update`** in the top bar (or **`+ Log today's update`** in the Daily Build Log section, or **`+ Add certificate`** in Paper Trail).
2. Add your **Daily Log**, **Certificate**, or **Project** to preview it instantly.
3. Open the **Publish Live** tab:
   - **Zero setup**: click **Download `portfolio.json`** (or **Copy JSON**) and replace `data/portfolio.json` on GitHub.
   - **1-click live commit**: paste a GitHub Fine-Grained Personal Access Token (`Contents: Read & Write` on `Tejas7575.github.io` only). Your token stays strictly inside your own browser—never stored in this repository.

### Option B — Edit `data/portfolio.json` Directly on GitHub
Open [`data/portfolio.json`](data/portfolio.json) on GitHub, click the pencil icon, add your new entry to `"dailyLogs"`, `"certificates"`, or `"projects"`, and commit. GitHub Pages automatically redeploys your live portfolio in ~30–60 seconds.

For certificate images, upload the image file into `assets/certs/` and reference `"image": "assets/certs/your-file.png"`.

## Local Preview
```bash
python -m http.server 8080
```
Then open `http://localhost:8080`.
