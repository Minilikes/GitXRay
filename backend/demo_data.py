from schemas import GitXRayReport

DEMO_REPORTS: list[dict] = [
    {
        "id": "linksnap",
        "label": "ShortLink Studio (Web App)",
        "repo_url": "https://github.com/demo/shortlink-studio",
        "report": GitXRayReport(
            project_name="ShortLink Studio",
            one_liner="Turns long, messy web addresses into short branded links with live click counters.",
            problem_solved=(
                "Long URLs break in emails, look untrustworthy in messages, and offer no way to know "
                "whether anyone actually clicked them. ShortLink Studio creates neat 6-character links "
                "and counts every visit in real time."
            ),
            how_it_works_steps=[
                "You paste a long website address into the clean web form and optionally pick a custom slug.",
                "The backend checks that the link is safe, creates a unique short code, and saves it in fast memory.",
                "When someone clicks your short link, the redirect engine looks up the original address in milliseconds.",
                "At the same time, it adds +1 to your click counter so your dashboard updates right away.",
            ],
            app_kind="web_app",
            nodes=[
                {
                    "id": "visitor",
                    "title": "Visitor Browser",
                    "role": "frontend",
                    "plain_english": "The screen where you paste long links, pick custom names, and view your click stats.",
                },
                {
                    "id": "api",
                    "title": "Link Gatekeeper",
                    "role": "api",
                    "plain_english": "Receives new link requests, checks that URLs are valid, and handles instant redirects.",
                },
                {
                    "id": "cache",
                    "title": "Speed Memory",
                    "role": "database",
                    "plain_english": "Keeps popular short links in ultra-fast memory so redirects happen in a blink.",
                },
                {
                    "id": "analytics",
                    "title": "Click Counter",
                    "role": "worker",
                    "plain_english": "Quietly records each visit and browser type in the background without slowing down the redirect.",
                },
                {
                    "id": "postgres",
                    "title": "Link Vault",
                    "role": "database",
                    "plain_english": "Permanently stores every short code, destination address, and daily click total.",
                },
            ],
            edges=[
                {"source": "visitor", "target": "api", "data_label": "Submits long URL"},
                {"source": "api", "target": "cache", "data_label": "Checks instant lookup"},
                {"source": "api", "target": "postgres", "data_label": "Saves new short link"},
                {"source": "api", "target": "analytics", "data_label": "Logs click event"},
                {"source": "analytics", "target": "postgres", "data_label": "Updates click totals"},
            ],
            wireframe=[
                {
                    "section_type": "navbar",
                    "heading": "ShortLink Studio",
                    "items": ["Create Link", "Live Stats", "Custom Domains", "Sign In"],
                },
                {
                    "section_type": "hero",
                    "heading": "Make every link short, memorable, and measurable",
                    "items": ["Paste a URL below to shorten in one click", "No account needed to test"],
                },
                {
                    "section_type": "form",
                    "heading": "Create a Short Link",
                    "items": ["Destination URL (https://...)", "Custom Alias (optional)", "Shorten Link"],
                },
                {
                    "section_type": "cards",
                    "heading": "Recent Links & Live Traffic",
                    "items": [
                        "s.link/launch -> 1,428 clicks",
                        "s.link/pricing -> 612 clicks",
                        "s.link/docs -> 394 clicks",
                    ],
                },
            ],
            guide_context=(
                "Project: ShortLink Studio. Purpose: A web app that turns long URLs into short links and tracks clicks. "
                "Frontend: React dashboard where users paste URLs and view analytics cards. "
                "Backend: API server that validates URLs, generates 6-character short codes, and redirects visitors. "
                "Storage: Redis-style Speed Memory caches hot links for instant redirects; Link Vault database stores all links and click totals permanently. "
                "Background worker records click events asynchronously so redirects stay fast."
            ),
        ).model_dump(),
    },
    {
        "id": "receipt-ai",
        "label": "ReceiptGenie (AI Expense Reader)",
        "repo_url": "https://github.com/demo/receipt-genie",
        "report": GitXRayReport(
            project_name="ReceiptGenie",
            one_liner="Reads messy photos of paper receipts and sorts them into a clean expense report.",
            problem_solved=(
                "Typing totals, dates, and store names from crumpled paper receipts into spreadsheets takes hours. "
                "ReceiptGenie lets you drop in a photo and automatically pulls out the merchant, tax, and category."
            ),
            how_it_works_steps=[
                "You drag and drop a receipt photo or PDF into the upload box.",
                "The server safely stores the image and sends a copy to the AI Vision Reader.",
                "The AI spots the store name, date, individual items, and total amount in plain structured fields.",
                "Your cleaned receipt appears in a review table ready to export as a spreadsheet.",
            ],
            app_kind="web_app",
            nodes=[
                {
                    "id": "uploader",
                    "title": "Upload Screen",
                    "role": "frontend",
                    "plain_english": "A simple web page where you drop receipt photos and review the extracted totals.",
                },
                {
                    "id": "gateway",
                    "title": "Upload Handler",
                    "role": "api",
                    "plain_english": "Checks file size and format, then coordinates the scanning workflow.",
                },
                {
                    "id": "bucket",
                    "title": "Photo Locker",
                    "role": "external",
                    "plain_english": "Holds your original receipt image safely so you can always view the proof later.",
                },
                {
                    "id": "vision",
                    "title": "AI Vision Reader",
                    "role": "ai",
                    "plain_english": "Reads printed or faded text from the photo and guesses the expense category.",
                },
                {
                    "id": "ledger",
                    "title": "Expense Table",
                    "role": "database",
                    "plain_english": "Saves the clean merchant, date, tax, and total so you can filter or export CSVs.",
                },
            ],
            edges=[
                {"source": "uploader", "target": "gateway", "data_label": "Uploads receipt photo"},
                {"source": "gateway", "target": "bucket", "data_label": "Stores original image"},
                {"source": "gateway", "target": "vision", "data_label": "Sends image for reading"},
                {"source": "vision", "target": "ledger", "data_label": "Saves structured receipt"},
                {"source": "ledger", "target": "uploader", "data_label": "Shows expense row"},
            ],
            wireframe=[
                {
                    "section_type": "navbar",
                    "heading": "ReceiptGenie",
                    "items": ["Inbox", "Monthly Report", "Export CSV"],
                },
                {
                    "section_type": "sidebar",
                    "heading": "Categories",
                    "items": ["All Receipts (24)", "Meals & Coffee", "Travel", "Office Supplies"],
                },
                {
                    "section_type": "form",
                    "heading": "Scan a New Receipt",
                    "items": ["Drop receipt photo (.jpg, .png, .pdf)", "Auto-detect currency", "Scan Receipt"],
                },
                {
                    "section_type": "cards",
                    "heading": "Extracted Expenses",
                    "items": [
                        "Blue Bottle Coffee - $8.50 (Meals)",
                        "City Metro Pass - $33.00 (Travel)",
                        "Staples Paper - $19.99 (Supplies)",
                    ],
                },
            ],
            guide_context=(
                "Project: ReceiptGenie. Purpose: Turns receipt photos into structured expense entries. "
                "Users upload a JPG, PNG, or PDF on the web dashboard. The Upload Handler validates the file, "
                "saves the original photo in cloud object storage (Photo Locker), and sends it to the AI Vision Reader "
                "to extract merchant, date, line items, tax, and category. Extracted records are saved in the Expense Table database "
                "for search and CSV export."
            ),
        ).model_dump(),
    },
    {
        "id": "tinycron",
        "label": "PulseCheck CLI (API & Terminal Monitor)",
        "repo_url": "https://github.com/demo/pulsecheck-cli",
        "report": GitXRayReport(
            project_name="PulseCheck CLI",
            one_liner="A lightweight terminal tool that watches your websites and alerts you the moment one goes down.",
            problem_solved=(
                "Small teams often find out their website crashed only when a customer complains. "
                "PulseCheck runs from any terminal or tiny server, pings your URLs on a schedule, and posts instant alerts."
            ),
            how_it_works_steps=[
                "You list the website addresses you care about in a simple text config file.",
                "Running the command starts a timer loop that visits each site every 60 seconds.",
                "It measures how fast each page responds and verifies that the status is healthy.",
                "If a site fails twice in a row, it sends an instant message to Slack or Discord.",
            ],
            app_kind="api_or_cli",
            nodes=[
                {
                    "id": "cli",
                    "title": "Terminal Command",
                    "role": "frontend",
                    "plain_english": "The command you type in your terminal to start monitoring or run a one-time check.",
                },
                {
                    "id": "config",
                    "title": "Watchlist File",
                    "role": "database",
                    "plain_english": "A plain text file listing the URLs, check frequency, and alert channel.",
                },
                {
                    "id": "prober",
                    "title": "Health Checker",
                    "role": "worker",
                    "plain_english": "Visits every website on schedule and measures response speed and status.",
                },
                {
                    "id": "targets",
                    "title": "Your Websites",
                    "role": "external",
                    "plain_english": "The live web pages or APIs being checked for uptime and slowdowns.",
                },
                {
                    "id": "notifier",
                    "title": "Alert Messenger",
                    "role": "api",
                    "plain_english": "Posts a friendly warning to Slack or Discord when a site stops responding.",
                },
            ],
            edges=[
                {"source": "cli", "target": "config", "data_label": "Reads watchlist URLs"},
                {"source": "cli", "target": "prober", "data_label": "Starts check loop"},
                {"source": "prober", "target": "targets", "data_label": "Pings every 60s"},
                {"source": "prober", "target": "notifier", "data_label": "Triggers outage alert"},
            ],
            wireframe=[
                {
                    "section_type": "terminal",
                    "heading": "pulsecheck watch --config sites.yaml",
                    "items": [
                        "[18:01:00] Checking 3 endpoints every 60s...",
                        "OK   200  https://myapp.com          112ms",
                        "OK   200  https://api.myapp.com      84ms",
                        "FAIL 503  https://checkout.myapp.com timeout -> Alert sent to #ops",
                    ],
                },
                {
                    "section_type": "cards",
                    "heading": "Available Commands",
                    "items": [
                        "pulsecheck init -> Creates sample watchlist",
                        "pulsecheck test -> Runs one instant check",
                        "pulsecheck watch -> Runs continuous monitor",
                    ],
                },
            ],
            guide_context=(
                "Project: PulseCheck CLI. Purpose: A command-line uptime monitor for websites and APIs. "
                "There is no browser UI; users run commands like 'pulsecheck watch' in a terminal. "
                "It reads target URLs from a YAML watchlist file, pings each URL every 60 seconds using an async health checker, "
                "prints live latency in the terminal, and sends webhook alerts to Slack or Discord if a site fails."
            ),
        ).model_dump(),
    },
]
