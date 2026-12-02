require("dotenv").config();

const mongoose = require("mongoose");
const connectDB = require("../config/db");
const Project = require("../models/Project");

const sampleProjects = [
    {
        title: "Finio Finance",
        shortLabel: "FINIO.",
        description: "Personal finance dashboard concept",
        tags: ["HTML", "CSS", "JavaScript"],
        artTheme: "art-one",
        displayOrder: 1,
        featured: true
    },
    {
        title: "Restaurant Platform",
        shortLabel: "ORDERLY.",
        description: "Online ordering experience concept",
        tags: ["React", "Node.js", "MongoDB"],
        artTheme: "art-two",
        displayOrder: 2,
        featured: false
    },
    {
        title: "Creative Studio",
        shortLabel: "STUDIO.",
        description: "Modern agency website concept",
        tags: ["HTML", "CSS", "JavaScript"],
        artTheme: "art-three",
        displayOrder: 3,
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
