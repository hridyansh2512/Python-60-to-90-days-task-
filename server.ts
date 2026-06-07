import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(express.json());

const PORT = 3000;

// Initialize Gemini Client
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

// Helper to double-check key existence
function checkApiKey(req: express.Request, res: express.Response, next: express.NextFunction) {
  if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === "MY_GEMINI_API_KEY") {
    res.status(500).json({
      error: "Gemini API key is not configured. Please supply a valid GEMINI_API_KEY under the Secrets panel in the AI Studio settings."
    });
    return;
  }
  next();
}

// 1. Generate Custom Curriculum Endpoint
app.post("/api/generate-curriculum", checkApiKey, async (req, res) => {
  try {
    const { topics, totalDays, level, hoursPerDay, learningFocus } = req.body;

    const validatedDays = totalDays ? Math.max(60, Math.min(90, parseInt(totalDays))) : 75;
    const validatedLevel = level || "beginner";
    const validatedFocus = learningFocus || "balanced";
    const listTopics = Array.isArray(topics) ? topics : ["Python", "Pandas", "Numpy", "Matplotlib", "Django", "AI/ML", "Deep learning"];

    const prompt = `You are a world-class computer science dean and curriculum designer.
Create a step-by-step progress curriculum roadmap for learning these technologies from baseline ${validatedLevel} to highly advanced level in exactly ${validatedDays} days.
Target Topics to master: ${listTopics.join(", ")}.
Daily commitment hours: ${hoursPerDay || 2} hours.
Primary learning emphasis: ${validatedFocus} (e.g. hands-on-driven vs theoretical).

Break the ${validatedDays}-day curriculum into sequential chronologically ordered logical blocks (aim for 4 to 6 blocks totaling exactly ${validatedDays} days). Each block should have the startDay, endDay, clear title, a description, and specific focus areas.
Also, design 3-5 major milestone days (e.g. Day 15, Day 30...) with milestone project titles to mark progression benchmarks.

Respond strictly with valid JSON conforming to this schema specification. Do not include any JSON wrappers or markdown styling output outside the schema.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: ["title", "description", "blocks", "milestones"],
          properties: {
            title: {
              type: Type.STRING,
              description: "Elegant custom title for this tailored learning curriculum."
            },
            description: {
              type: Type.STRING,
              description: "High-level overview description of the transformation and goals."
            },
            blocks: {
              type: Type.ARRAY,
              description: "Sequential learning stages.",
              items: {
                type: Type.OBJECT,
                required: ["id", "name", "startDay", "endDay", "description", "topics"],
                properties: {
                  id: { type: Type.STRING },
                  name: { type: Type.STRING, description: "Name of this block, e.g., 'Block 1: Python Basics & Paradigm Fundamentals'" },
                  startDay: { type: Type.INTEGER, description: "Logical starting day index (e.g. 1)" },
                  endDay: { type: Type.INTEGER, description: "Logical ending day index (e.g. 15)" },
                  description: { type: Type.STRING, description: "Main objective and theme of this block." },
                  topics: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: "Explicit sub-concepts covered in this block"
                  }
                }
              }
            },
            milestones: {
              type: Type.ARRAY,
              description: "Core milestone checkpoints.",
              items: {
                type: Type.OBJECT,
                required: ["day", "title", "description"],
                properties: {
                  day: { type: Type.INTEGER, description: "Milestone day index" },
                  title: { type: Type.STRING, description: "Milestone challenge/project name" },
                  description: { type: Type.STRING, description: "Task detail for this checkpoint" }
                }
              }
            }
          }
        }
      }
    });

    const textOutput = response.text || "";
    res.json(JSON.parse(textOutput.trim()));
  } catch (error: any) {
    console.error("Failure generating curriculum:", error);
    res.status(500).json({ error: error?.message || "Internal server error generating curriculum" });
  }
});

// 2. Fetch specific day task Details
app.post("/api/get-day-task", checkApiKey, async (req, res) => {
  try {
    const { dayNumber, topic, blockInfo, totalDays, languageLevel } = req.body;

    const validatedDay = dayNumber ? parseInt(dayNumber) : 1;
    const validatedTopic = topic || "Python Basics";

    const prompt = `You are an expert personalized Senior Technical Tutor.
Develop a rigorous, interactive, and comprehensive daily training task for Day ${validatedDay} of a ${totalDays || 75}-day study track.
The primary topic of concentration is: "${validatedTopic}".
Target developer standard level: ${languageLevel || "beginner to advanced intermediate"}.
Block environment context of the day: ${blockInfo ? JSON.stringify(blockInfo) : "None"}.

You MUST compose a study card that provides:
1. Dynamic lesson content (deep theory breakdown, elegant and complete Python code samples, best practices).
2. 3 multiple-choice/true-false interactive progress-checking questions with individual option arrays, correctIndexes, and explanations.
3. 1 bite-sized, practical "Mini-Project" or coding exercise that reinforces this exact day's lesson. This must include clear requirements, starter template code, and practical evaluation steps.

Format your response strictly as valid JSON matching the schema specification provided. Ensure all content is returned in plain string with custom markdown for the 'explanation' and 'miniProject.description' properties.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: ["dayNumber", "title", "topic", "difficulty", "explanation", "checklist", "interactiveQuestions", "miniProject"],
          properties: {
            dayNumber: { type: Type.INTEGER },
            title: { type: Type.STRING, description: "Visual task title, e.g., 'Mastering Dictionary Comprehensions'" },
            topic: { type: Type.STRING },
            difficulty: { type: Type.STRING, description: "E.g. 'Introductory', 'Core Practice', 'Advanced'" },
            explanation: {
              type: Type.STRING,
              description: "Thorough textbook-level theory with marked code snippets (Markdown format) about the topic."
            },
            checklist: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "2 to 4 tangible takeaways to focus on during this task."
            },
            interactiveQuestions: {
              type: Type.ARRAY,
              description: "3 interactive knowledge questions.",
              items: {
                type: Type.OBJECT,
                required: ["id", "question", "type", "options", "correctIndex", "explanation"],
                properties: {
                  id: { type: Type.STRING },
                  question: { type: Type.STRING },
                  type: { type: Type.STRING, description: "Either 'multiple-choice' or 'true-false'" },
                  options: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: "Array of potential options. If true-false, should be ['True', 'False']."
                  },
                  correctIndex: { type: Type.INTEGER, description: "Index of correct option in options array (0-based)" },
                  explanation: { type: Type.STRING, description: "Detailed explanation of why this answer is correct." }
                }
              }
            },
            miniProject: {
              type: Type.OBJECT,
              required: ["title", "description", "requirements", "hints", "startingCode"],
              properties: {
                title: { type: Type.STRING, description: "Mini Project title" },
                description: { type: Type.STRING, description: "Detailed instructions and objectives of the project (Markdown)." },
                requirements: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING }
                },
                hints: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING }
                },
                startingCode: { type: Type.STRING, description: "Starter codebase template or partial implementation." }
              }
            }
          }
        }
      }
    });

    const textOutput = response.text || "";
    res.json(JSON.parse(textOutput.trim()));
  } catch (error: any) {
    console.error("Failure generating day task:", error);
    res.status(500).json({ error: error?.message || "Internal server error fetching daily task" });
  }
});

// 3. Evaluate User Submission Endpoint
app.post("/api/evaluate-task", checkApiKey, async (req, res) => {
  try {
    const { dayTask, questionsAnswers, codeSubmission, notes } = req.body;

    const prompt = `You are a senior code-reviewer, technical mentor, and examiner.
Analyze the user's responses and software submission for this daily task:
Task Title: "${dayTask.title}"
Subconcept Topic: "${dayTask.topic}"

-- EXAM QUESTIONS SUBMITTED STATE --
${dayTask.interactiveQuestions.map((q: any, idx: number) => {
  const userAnsIdx = questionsAnswers[idx];
  const isCorrect = userAnsIdx === q.correctIndex;
  return `Question: "${q.question}"
Correct Answer Option: "${q.options[q.correctIndex]}"
User Provided Match Option: "${userAnsIdx !== undefined && userAnsIdx !== null ? q.options[userAnsIdx] : "UNANSWERED"}"
Correct: ${isCorrect}`;
}).join("\n\n")}

-- MINI-PROJECT USER CODE SUBMISSION --
\`\`\`python
${codeSubmission || "# No code submitted"}
\`\`\`

-- USER ADDITIONAL NOTES / TEXT RESPONSES --
"${notes || "None provided"}"

Conduct a helpful, encouraging, yet rigorous technical review of the code execution.
- Score correct questions.
- Provide a brief code analysis. Check for potential code logic errors, syntactical bugs, efficiency suggestions, and best practices.
- Deliver an annotated revisedCode version that optimizes or solves the mini-project perfectly based on their submission.
- End with motivational words guiding them toward the next day's task.

Respond STRICTLY with valid JSON conforming to the schema specification. Do not include markdown code wrapping around the JSON.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: ["questionsFeedback", "overallScore", "codeReview", "mentorWords"],
          properties: {
            questionsFeedback: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                required: ["correct", "feedback"],
                properties: {
                  correct: { type: Type.BOOLEAN },
                  feedback: { type: Type.STRING, description: "Personal concise note on their choice." }
                }
              }
            },
            overallScore: { type: Type.INTEGER, description: "An aggregate evaluation grade from 0 to 100 representing their task standard." },
            codeReview: {
              type: Type.OBJECT,
              required: ["approved", "strengths", "improvementAreas", "revisedCode", "detailedAnalysis"],
              properties: {
                approved: { type: Type.BOOLEAN, description: "True if code compiles/looks operational, or if correct logic attempt is made." },
                strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
                improvementAreas: { type: Type.ARRAY, items: { type: Type.STRING } },
                revisedCode: { type: Type.STRING, description: "A beautifully refactored, optimized version of the python code block with inline comments." },
                detailedAnalysis: { type: Type.STRING, description: "Thorough line-by-line or concept-by-concept feedback on their solution (Markdown)." }
              }
            },
            mentorWords: { type: Type.STRING, description: "Constructive feedback and reminders for progression." }
          }
        }
      }
    });

    const textOutput = response.text || "";
    res.json(JSON.parse(textOutput.trim()));
  } catch (error: any) {
    console.error("Failure evaluating task:", error);
    res.status(500).json({ error: error?.message || "Internal server error analyzing code and questions submission" });
  }
});

// 4. Tutor General Q&A Chat Endpoint
app.post("/api/chat", checkApiKey, async (req, res) => {
  try {
    const { messages, dayTask, currentProgress } = req.body;

    const chatHistory = Array.isArray(messages) ? messages : [];
    const activeTaskContext = dayTask ? `Active Lesson under discussion: "Day ${dayTask.dayNumber} - ${dayTask.title}". Topic: ${dayTask.topic}. Checklist: ${JSON.stringify(dayTask.checklist)}. Project Context: ${dayTask.miniProject?.title}.` : "No active task selected yet, onboarding stage.";
    const progressContext = currentProgress ? `Student current milestones: Day ${currentProgress.currentDay} in an active ${currentProgress.totalDays}-day track.` : "";

    const systemInstruction = `You are an encouraging, experienced, and highly skilled expert AI Tutor.
Your goal is to guide students as they learn Python, Pandas, Numpy, Matplotlib, Django, AI/ML, and Deep learning.
Keep answers incredibly engaging, technically pristine, and rich in explanation.
Provide clear code formatting blocks inside your markdown.
Answer questions directly while adhering to excellent programming styles.
Always refer to the current lesson or general curriculum milestones when appropriate.

${activeTaskContext}
${progressContext}`;

    // Convert chat history format
    const formattedContents = chatHistory.map((m: any) => ({
      role: m.role === "user" ? "user" as const : "model" as const,
      parts: [{ text: m.content }]
    }));

    // If chatHistory is empty, default user query is needed
    if (formattedContents.length === 0) {
      formattedContents.push({
        role: "user" as const,
        parts: [{ text: "Introduce yourself as my Personal AI Curriculum Tutor and give me a motivational greeting!" }]
      });
    }

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: formattedContents,
      config: {
        systemInstruction,
        temperature: 0.7,
      }
    });

    res.json({ message: response.text || "I apologize, I could not generate a response. Please ask again!" });
  } catch (error: any) {
    console.error("Failure in tutor chat:", error);
    res.status(500).json({ error: error?.message || "Internal server error calling the AI tutor" });
  }
});

// Configure Vite middleware or static serving
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // production build folder
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`AI Tech Tutor Application Server running securely at http://localhost:${PORT}`);
  });
}

startServer();
