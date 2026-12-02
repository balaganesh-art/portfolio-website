require("dotenv").config();

const readline = require("readline");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const connectDB = require("../config/db");
const Admin = require("../models/Admin");

const BCRYPT_COST = 12;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function promptText(question) {
    return new Promise((resolve, reject) => {
        const rl = readline.createInterface({
            input: process.stdin,
            output: process.stdout
        });

        let settled = false;

        rl.on("SIGINT", () => {
            if (settled) {
                return;
            }
            settled = true;
            rl.close();
            process.stdout.write("\n");
            reject(new Error("Setup cancelled by user."));
        });

        rl.question(question, (answer) => {
            if (settled) {
                return;
            }
            settled = true;
            rl.close();
            resolve(answer);
        });
    });
}

function promptHidden(question) {
    return new Promise((resolve, reject) => {
        if (!process.stdin.isTTY) {
            reject(new Error("Interactive terminal required for hidden password input."));
            return;
        }

        process.stdout.write(question);
        process.stdin.resume();
        process.stdin.setRawMode(true);

        const chars = [];
        let cleanedUp = false;
        let settled = false;

        function cleanup() {
            if (cleanedUp) {
                return;
            }
            cleanedUp = true;
            process.stdin.removeListener("data", onData);
            process.stdin.removeListener("end", onEnd);
            process.stdin.removeListener("error", onError);
            try {
                if (typeof process.stdin.setRawMode === "function") {
                    process.stdin.setRawMode(false);
                }
            } catch {
                // Ignore if stream already closed
            }
            process.stdin.pause();
        }

        function finish(fn, value) {
            if (settled) {
                return;
            }
            settled = true;
            cleanup();
            fn(value);
        }

        function onEnd() {
            process.stdout.write("\n");
            finish(reject, new Error("Input stream ended unexpectedly."));
        }

        function onError(err) {
            process.stdout.write("\n");
            finish(reject, err);
        }

        function onData(buffer) {
            const input = buffer.toString("utf8");
            let i = 0;

            while (i < input.length) {
                const ch = input[i];
                const code = ch.charCodeAt(0);

                // Ignore ANSI / terminal escape sequences (arrows, Home, End, Delete, F1-F12)
                if (code === 27) {
                    const next = input[i + 1];
                    if (next === "[") {
                        i += 2;
                        while (i < input.length) {
                            const seqCode = input.charCodeAt(i);
                            i += 1;
                            if (seqCode >= 64 && seqCode <= 126) {
                                break;
                            }
                        }
                        continue;
                    }
                    if (next === "O") {
                        i += i + 2 < input.length ? 3 : 2;
                        continue;
                    }
                    i += 1;
                    continue;
                }

                // Enter (\r or \n) or Ctrl+D (\u0004)
                if (ch === "\r" || ch === "\n" || code === 4) {
                    process.stdout.write("\n");
                    finish(resolve, chars.join(""));
                    return;
                }

                // Ctrl+C (\u0003)
                if (code === 3) {
                    process.stdout.write("\n");
                    finish(reject, new Error("Setup cancelled by user."));
                    return;
                }

                // Backspace (\u0008 or \u007f)
                if (code === 8 || code === 127) {
                    if (chars.length > 0) {
                        chars.pop();
                    }
                    i += 1;
                    continue;
                }

                // Ignore remaining control characters, record printable characters silently
                if (code >= 32) {
                    chars.push(ch);
                }
                i += 1;
            }
        }

        process.stdin.on("data", onData);
        process.stdin.on("end", onEnd);
        process.stdin.on("error", onError);
    });
}

async function seedAdmin() {
    if (process.argv.length > 2) {
        console.error(
            "Do not pass email or password as command-line arguments. Run 'npm run seed:admin' interactively."
        );
        process.exit(1);
    }

    let password = "";
    let confirmPassword = "";

    try {
        const defaultEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
        const emailPrompt = defaultEmail
            ? `Admin email [${defaultEmail}]: `
            : "Admin email: ";

        const enteredEmail = (await promptText(emailPrompt)).trim().toLowerCase();
        const email = enteredEmail || defaultEmail;

        if (!email || email.length > 254 || !EMAIL_REGEX.test(email)) {
            console.error("Invalid email address.");
            process.exitCode = 1;
            return;
        }

        password = await promptHidden("Admin password (12-72 bytes, hidden): ");
        if (!password.trim()) {
            console.error("Password cannot contain only whitespace.");
            process.exitCode = 1;
            return;
        }
        if (password.length < 12) {
            console.error("Password must be at least 12 characters.");
            process.exitCode = 1;
            return;
        }
        if (Buffer.byteLength(password, "utf8") > 72) {
            console.error("Password must not exceed 72 bytes.");
            process.exitCode = 1;
            return;
        }

        confirmPassword = await promptHidden("Confirm admin password (hidden): ");
        if (password !== confirmPassword) {
            console.error("Passwords do not match.");
            process.exitCode = 1;
            return;
        }

        await connectDB();

        const existingCount = await Admin.countDocuments();
        if (existingCount > 0) {
            console.log("Admin setup skipped: an admin account already exists.");
            return;
        }

        await Admin.init();

        const passwordHash = await bcrypt.hash(password, BCRYPT_COST);
        await Admin.create({ email, passwordHash });

        console.log(`Admin account created for ${email}.`);
    } catch (error) {
        console.error(`Admin setup failed: ${error.message}`);
        process.exitCode = 1;
    } finally {
        password = "";
        confirmPassword = "";
        if (mongoose.connection.readyState !== 0) {
            await mongoose.connection.close();
        }
    }
}

seedAdmin();
