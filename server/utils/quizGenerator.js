const { GoogleGenAI } = require("@google/genai");

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

const generateQuizFromText = async (text) => {
  if (!text || !text.trim()) {
    return [];
  }

  const cleanedText = text
    .replace(/\r/g, " ")
    .replace(/\n+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (cleanedText.length < 100) {
    return [];
  }

  const prompt = `
You are an expert educational quiz generator.

Create a high-quality multiple-choice quiz ONLY from the
information contained in the provided document.

IMPORTANT RULES:

1. Generate exactly 5 questions.
2. Every question must be directly answerable from the document.
3. Do NOT use outside knowledge.
4. Do NOT invent facts.
5. Each question must have exactly 4 options.
6. Exactly ONE option must be correct.
7. The three incorrect options must be plausible but clearly incorrect
   according to the document.
8. Do NOT use entire paragraphs as options.
9. Options should be short and meaningful.
10. Avoid questions like:
    "Which statement is supported by the document?"
11. Instead, ask specific questions about concepts, facts, definitions,
    relationships, processes, examples, or important details found in
    the document.
12. Include a clear explanation for every correct answer.
13. The correctAnswer must exactly match one of the four options.
14. Do not use markdown.
15. Return ONLY valid JSON.

Return this exact structure:

{
  "questions": [
    {
      "question": "Question text",
      "options": [
        "Option A",
        "Option B",
        "Option C",
        "Option D"
      ],
      "correctAnswer": "Exactly one option",
      "explanation": "Why this answer is correct according to the document"
    }
  ]
}

DOCUMENT CONTENT:

${cleanedText}
`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.8-flash",

      contents: prompt,

      config: {
        responseMimeType: "application/json",

        responseSchema: {
          type: "object",

          properties: {
            questions: {
              type: "array",

              items: {
                type: "object",

                properties: {
                  question: {
                    type: "string",
                  },

                  options: {
                    type: "array",

                    items: {
                      type: "string",
                    },
                  },

                  correctAnswer: {
                    type: "string",
                  },

                  explanation: {
                    type: "string",
                  },
                },

                required: [
                  "question",
                  "options",
                  "correctAnswer",
                  "explanation",
                ],
              },
            },
          },

          required: ["questions"],
        },
      },
    });

    const result = JSON.parse(response.text);

    if (
      !result.questions ||
      !Array.isArray(result.questions)
    ) {
      return [];
    }

    const validQuestions = result.questions.filter(
      (question) => {
        if (
          !question.question ||
          !question.options ||
          !Array.isArray(question.options) ||
          question.options.length !== 4 ||
          !question.correctAnswer ||
          !question.explanation
        ) {
          return false;
        }

        const correctAnswerExists =
          question.options.includes(
            question.correctAnswer
          );

        if (!correctAnswerExists) {
          return false;
        }

        const uniqueOptions = new Set(
          question.options.map((option) =>
            option.trim().toLowerCase()
          )
        );

        if (uniqueOptions.size !== 4) {
          return false;
        }

        return true;
      }
    );

    return validQuestions.slice(0, 5);
  } catch (error) {
    console.error(
      "Gemini quiz generation error:",
      error.message
    );

    return [];
  }
};

module.exports = generateQuizFromText;