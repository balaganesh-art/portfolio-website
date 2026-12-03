require("dotenv").config();

const mongoose = require("mongoose");
const connectDB = require("../config/db");
const Project = require("../models/Project");

const sampleProjects = [
    {
        title: "StreetMenu NYC",
        shortLabel: "STREETMENU.",
        category: "Restaurant & Food Business Website Concept",
        description:
            "A concept storefront (not a commissioned client site) for food trucks and independent kitchens, showcasing mobile-first menus and two interactive demos: Cinder & Rice and SOL TACO.",
        tags: ["HTML5", "CSS3", "JavaScript", "Responsive UI"],
        artTheme: "art-one",
        displayOrder: 1,
        liveUrl: "https://clever-bienenstitch-d7e7ff.netlify.app/",
        repoUrl: "",
        imageUrl: "/images/projects/streetmenu-nyc.png",
        featured: true
    },
    {
        title: "Elevate",
        shortLabel: "ELEVATE.",
        category: "Productivity Web Application",
        description:
            "A browser-based personal performance and daily execution PWA combining voice-to-plan AI scheduling, 30-day habit heatmaps, focus blocks with audio chimes, and executive scorecards behind user accounts.",
        tags: ["HTML5", "CSS3", "JavaScript", "PWA"],
        artTheme: "art-two",
        displayOrder: 2,
        liveUrl: "https://extraordinary-klepon-09ec11.netlify.app/",
        repoUrl: "",
        imageUrl: "/images/projects/elevate.png",
        featured: false
    },
    {
        title: "Creator Desk",
        shortLabel: "CREATOR DESK.",
        category: "Creator Productivity Platform",
        description:
            "A dark-mode creator workspace organized around Today, Progress, Pipeline, Calendar, Ideas, Prompt Library, and Account management behind authenticated user accounts.",
        tags: ["HTML5", "CSS3", "JavaScript"],
        artTheme: "art-three",
        displayOrder: 3,
        liveUrl: "https://stellar-youtiao-1edf44.netlify.app/",
        repoUrl: "",
        imageUrl: "",
        featured: false
    }
];

async function seedProjects() {
    try {
        await connectDB();

        const existingCount = await Project.countDocuments();
        if (existingCount > 0) {
            console.log(`Seed skipped: ${existingCount} project(s) already exist in MongoDB.`);
            return;
        }

        const inserted = await Project.insertMany(sampleProjects);
        console.log(`Seed complete: inserted ${inserted.length} projects.`);
    } catch (error) {
        console.error(`Seed failed: ${error.message}`);
        process.exitCode = 1;
    } finally {
        await mongoose.connection.close();
    }
}

seedProjects();
