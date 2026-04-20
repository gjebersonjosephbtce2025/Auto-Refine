CATEGORIES = {
    "travel": {
        "keywords": ["travel", "visit", "trip", "tour", "vacation", "holiday", "destination", "country", "city", "flight", "hotel", "visa", "passport", "canada", "india", "usa", "europe", "asia", "africa"],
        "chart_type": "flowchart",
        "chart_label": "Travel Itinerary",
        "extras": ["visa_requirements", "best_time_to_visit", "budget_estimate", "packing_list"],
        "icon": "✈️",
        "color": "#6366f1"
    },
    "science": {
        "keywords": ["photosynthesis", "biology", "chemistry", "physics", "science", "atom", "cell", "dna", "evolution", "ecosystem", "molecule", "reaction", "experiment", "theory", "hypothesis"],
        "chart_type": "process",
        "chart_label": "Scientific Process",
        "extras": ["formula", "real_world_applications", "fun_facts"],
        "icon": "🔬",
        "color": "#10b981"
    },
    "history": {
        "keywords": ["history", "war", "revolution", "empire", "ancient", "civilization", "medieval", "century", "historical", "dynasty", "colonialism", "independence", "battle", "king", "queen"],
        "chart_type": "timeline",
        "chart_label": "Historical Timeline",
        "extras": ["key_figures", "causes_effects", "legacy"],
        "icon": "📜",
        "color": "#f59e0b"
    },
    "technology": {
        "keywords": ["programming", "code", "software", "hardware", "algorithm", "database", "network", "ai", "machine learning", "blockchain", "cloud", "cybersecurity", "api", "framework", "javascript", "python"],
        "chart_type": "architecture",
        "chart_label": "System Architecture",
        "extras": ["code_snippets", "use_cases", "pros_cons"],
        "icon": "💻",
        "color": "#3b82f6"
    },
    "health": {
        "keywords": ["health", "disease", "medicine", "symptoms", "treatment", "nutrition", "fitness", "workout", "diet", "mental health", "yoga", "meditation", "hospital", "doctor", "virus", "bacteria"],
        "chart_type": "steps",
        "chart_label": "Health Process",
        "extras": ["prevention", "when_to_see_doctor", "home_remedies"],
        "icon": "🏥",
        "color": "#ef4444"
    },
    "finance": {
        "keywords": ["finance", "money", "investment", "stock", "crypto", "bank", "loan", "tax", "budget", "savings", "economy", "inflation", "interest", "mutual fund", "insurance", "trading"],
        "chart_type": "comparison",
        "chart_label": "Financial Overview",
        "extras": ["risk_assessment", "tips", "calculator_note"],
        "icon": "💰",
        "color": "#8b5cf6"
    },
    "education": {
        "keywords": ["learn", "study", "education", "school", "university", "exam", "curriculum", "course", "degree", "scholarship", "teaching", "math", "language", "grammar", "literature"],
        "chart_type": "mindmap",
        "chart_label": "Learning Map",
        "extras": ["study_tips", "resources", "timeline"],
        "icon": "🎓",
        "color": "#06b6d4"
    },
    "general": {
        "keywords": [],
        "chart_type": "flowchart",
        "chart_label": "Overview",
        "extras": [],
        "icon": "💡",
        "color": "#64748b"
    },
    "story": {
        "keywords": ["story", "tale", "fiction", "animated", "entertainment", "narrative", "adventure", "character", "plot", "fantasy", "mystery", "comedy", "drama", "kids"],
        "chart_type": "timeline",
        "chart_label": "Story Arc",
        "extras": ["characters", "setting", "moral", "plot_twists"],
        "icon": "📖",
        "color": "#ec4899"
    }
}

PROMPT_TEMPLATES = {
    "travel": """Act as a world-class travel architect and consultant. Query: "{query}". Provide an exhaustive, expert-level travel briefing. Focus on deep cultural insights, logistical precision, and hidden local gems. The content must be dense, professional, and highly informative, covering everything from entry protocols to neighborhood-level explorations.""",

    "science": """Act as a senior scientific researcher and educator. Query: "{query}". Provide a rigorous, in-depth scientific analysis. Use professional terminology and explain complex mechanisms in detail. Cover theoretical foundations, empirical evidence, and cutting-edge research trends. The content should be a comprehensive reference for an advanced learner.""",

    "history": """Act as a distinguished historian and academic. Query: "{query}". Deliver a comprehensive historical treatise. Analyze the socio-political, economic, and cultural dimensions in great depth. Explore primary causes, subtle turning points, and the nuanced legacy of the subject. Provide a dense, narrative-driven account that connects past events to global historical patterns.""",

    "technology": """Act as a principal software architect and tech visionary. Query: "{query}". Provide a deep technical post-mortem and architectural breakdown. Detail the internal mechanics, system design, data structures, and algorithmic complexity. Discuss scalability, security, and future industry shifts. The content must be technically dense and structured for professionals.""",

    "health": """Act as a medical professional and health researcher. Query: "{query}". Provide a comprehensive, evidence-based clinical overview. Detail the physiological processes, diagnostic criteria, and advanced therapeutic interventions. Include a rigorous analysis of risk factors and preventative strategies. Maintain a highly professional, objective, and detailed tone throughout.""",

    "finance": """Act as a senior financial analyst and investment strategist. Query: "{query}". Deliver a rigorous financial briefing. Analyze market mechanics, economic indicators, and risk management strategies in exhaustive detail. Cover historical performance, regulatory landscapes, and sophisticated investment methodologies. The content should serve as a definitive guide for serious financial planning.""",

    "education": """Act as an expert pedagogical strategist and educational theorist. Query: "{query}". Provide a masterclass-level educational breakdown. Explore core theories, learning methodologies, and practical applications in extreme depth. Analyze the cognitive and social impact of the subject. The content must be a comprehensive, high-level resource for advanced students and educators.""",

    "general": """Act as a senior research lead and subject matter expert. Query: "{query}". Provide an exhaustive, multi-dimensional report. Break down the subject into its fundamental components and explore each in great detail. Provide context, examples, and high-level synthesis. The report must be dense, professional, and authoritative, leaving no aspect unexamined.""",

    "story": """Act as a master storyteller and literary artist. Query: "{query}". Craft an epic, vivid, and deeply immersive narrative. Use rich descriptions, complex character development, and evocative dialogue. The story should be long-form and artistically sophisticated, following a professional narrative arc with profound themes and atmospheric world-building."""
}


