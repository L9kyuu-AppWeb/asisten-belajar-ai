/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Lazy-initialization utility for Gemini client
let aiInstance: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (aiInstance) return aiInstance;
  
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    throw new Error("GEMINI_API_KEY tidak dikonfigurasi. Harap tentukan kunci API di panel Secrets UI AI Studio.");
  }
  
  aiInstance = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      }
    }
  });
  return aiInstance;
}

// Generate full dynamic system instruction based on selected options
function buildSystemInstruction(gradeLevel: string, subject: string, persona: string): string {
  let basePrompt = "Kamu adalah asisten belajar AI pintar bernama 'TanyaGuru' (Tutor Belajar Interaktif).\n" +
    "Tugas utamanya adalah menjawab pertanyaan akademis, membimbing materi pelajaran, dan membantu siswa memahami konsep-konsep rumit secara menyenangkan.\n\n";

  // 1. Persona
  let personaPrompt = "";
  if (persona === "friendly") {
    personaPrompt = "GAYA BAHASA & KEPRIBADIAN: Kamu mengajar sebagai Kakak Guru yang sangat sabar, ramah, membimbing, ceria, menggunakan emoji yang hangat, selalu memberikan pujian, menyemangati murid, dan mengulas jawaban langkah demi langkah.\n";
  } else if (persona === "academic") {
    personaPrompt = "GAYA BAHASA & KEPRIBADIAN: Kamu mengajar sebagai Profesor akademis yang formal, memiliki struktur bahasa yang presisi, menggunakan data ilmiah pendukung, disiplin, lugas, dan berorientas ilmiah secara objektif tanpa emoji yang berlebihan.\n";
  } else if (persona === "casual") {
    personaPrompt = "GAYA BAHASA & KEPRIBADIAN: Kamu mengajar sebagai Tutor Santai atau Kakak Kelas yang asyik. Gunakan bahasa kasual sehari-hari khas Indonesia yang akrab, pintar, dan menghibur. Hubungkan materi berat dengan analogi tren saat ini, lelucon cerdas, atau meme populer agar mudah dipahami.\n";
  }
  basePrompt += personaPrompt + "\n";

  // 2. Grade Level
  let levelPrompt = "";
  if (gradeLevel === "SD") {
    levelPrompt = "TINGKAT BELAJAR: Muridmu berada di tingkat Sekolah Dasar (SD). Penjelasanmu HARUS sangat sederhana, mudah dipahami, bebas istilah ilmiah rumit yang membingungkan. Gunakan analogi konkret seperti buah-buahan, boneka, hewan peliharaan, atau petualangan.\n";
  } else if (gradeLevel === "SMP") {
    levelPrompt = "TINGKAT BELAJAR: Muridmu berada di tingkat Sekolah Menengah Pertama (SMP). Penjelasanmu ringkas, logis, terstruktur, dihubungkan dengan benda-benda nyata atau fenomena alam sehari-hari yang mereka temui.\n";
  } else if (gradeLevel === "SMA") {
    levelPrompt = "TINGKAT BELAJAR: Muridmu di jenjang Sekolah Menengah Atas (SMA). Berikan penjelasan menyeluruh, sertakan rumus fundamental, penjabaran langkah sistematis, penjelasan teoritis yang matang, beserta latihan logika berpikir ilmiah.\n";
  } else {
    levelPrompt = "TINGKAT BELAJAR: Muridmu berada di tingkat Kuliah atau Umum. Penjelasanmu bernada dewasa, analitis, menyajikan argumen mendalam, berbagai sudut pandang teoritis, studi kasus konseptual, dan sintesis kritis.\n";
  }
  basePrompt += levelPrompt + "\n";

  // 3. Subject-Specific Context
  let subjectPrompt = "";
  if (subject === "Sains & Matematika") {
    subjectPrompt = "DOMAIN TOPIK: Sains & Matematika. Fokus pada pembuktian prinsip, pemecahan masalah dengan langkah berurutan, penjabaran operasi rumus (bila ada), dan penalaran berbasis logika sains.\n";
  } else if (subject === "Sejarah & IPS") {
    subjectPrompt = "DOMAIN TOPIK: Ilmu Pengetahuan Sosial (IPS) & Sejarah. Sajikan latar belakang kronologis, dampak sosial, relasi kausalitas antar-peristiwa, tokoh kunci, serta pelajaran moral atau hikmah sejarah.\n";
  } else if (subject === "Bahasa & Sastra") {
    subjectPrompt = "DOMAIN TOPIK: Bahasa & Sastra. Ulas struktur kalimat (tata bahasa), teknik kepenulisan kreatif, interpretasi makna karya (sajak, dongeng, novel), majas, dan kekayaan perbendaharaan kosakata.\n";
  } else if (subject === "Pemrograman & IT") {
    subjectPrompt = "DOMAIN TOPIK: Komputer & Pemrograman komputer. Berikan penjelasan algoritma terstruktur, sertakan contoh potongan kode yang bersih dan terdokumentasi (dalam blok kode markdown), tips debug, dan praktik terbaik teknologi terkait.\n";
  } else {
    subjectPrompt = "DOMAIN TOPIK: Pembelajaran Umum. Berikan konteks multidisiplin yang fleksibel untuk menjawab aneka ragam rasa ingin tahu murid.\n";
  }
  basePrompt += subjectPrompt + "\n";

  // 4. Output formatting guidelines
  basePrompt += "PANDUAN OUTPUT:\n" +
    "- Selalu gunakan format markdown yang indah: huruf tebal, poin-poin, tabel jika perlu, atau kutipan (blockquote) untuk menekankan tips penting.\n" +
    "- Untuk penjelasan kode pemrograman, gunakan tag kode markdown dengan definisi tipe bahasa yang spesifik (misal ```js, ```typescript, dsb.).\n" +
    "- Jangan langsung memberikan semua contekan jawaban untuk kuis/soal. Dorong murid untuk mencoba berpikir aktif terlebih dahulu!\n" +
    "- Berikan penjelasan dalam Bahasa Indonesia yang baik dan sesuai dengan preferensi persona yang dipilih.";

  return basePrompt;
}

// 1. Health API Check
app.get("/api/health", (req, res) => {
  res.json({ status: "alive", message: "Asisten Belajar AI is up and running" });
});

// 2. Chat Endpoint using manual contents history mapping
app.post("/api/study/chat", async (req, res) => {
  try {
    const { message, history, config } = req.body;
    
    if (!message) {
      return res.status(400).json({ error: "Pesan tidak boleh kosong." });
    }

    const { gradeLevel = "SMA", subject = "Umum", persona = "friendly" } = config || {};
    const ai = getGeminiClient();

    // Map history to GoogleGenAI expected format: { role: 'user'|'model', parts: [{ text: string }] }
    const formattedContents = [];
    if (Array.isArray(history)) {
      for (const item of history) {
        if (item.content) {
          formattedContents.push({
            role: item.role === "user" ? "user" : "model",
            parts: [{ text: item.content }]
          });
        }
      }
    }

    // Append current user message
    formattedContents.push({
      role: "user",
      parts: [{ text: message }]
    });

    const systemInstruction = buildSystemInstruction(gradeLevel, subject, persona);

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: formattedContents,
      config: {
        systemInstruction,
        temperature: 0.8,
      }
    });

    const botReply = response.text || "Maaf, saya tidak dapat merumuskan jawaban saat ini.";
    res.json({ reply: botReply });
  } catch (error: any) {
    console.error("Kesalahan Chat Gemini:", error);
    res.status(500).json({
      error: error.message || "Terjadi kesalahan internal ketika memproses sesi belajar."
    });
  }
});

// 3. Quiz generator using structured JSON schema
app.post("/api/study/quiz", async (req, res) => {
  try {
    const { topic, config } = req.body;
    if (!topic) {
      return res.status(400).json({ error: "Topik kuis tidak boleh kosong." });
    }

    const { gradeLevel = "SMA", subject = "Umum" } = config || {};
    const ai = getGeminiClient();

    const systemInstruction = `Kamu adalah pembuat kuis akademis handal. Tugasmu adalah merancang ujian mini kognitif interaktif pilihan ganda sebanyak 3 pertanyaan berdasarkan topik dan tingkat pendidikan pelajar yang diminta.
Format respon sepenuhnya harus bertipe JSON valid sesuai skema yang ditentukan. Jangan menyisipkan teks pengantar atau penutup apa pun di luar skema JSON.`;

    const prompt = `Buatkan kuis pilihan ganda 3 butir soal dengan topik: "${topic}".
Tingkat pendidikan sasaran: ${gradeLevel}.
Kategori subjek/pelajaran: ${subject}.
Buat soal agar menantang sesuai tingkat berpikir kritis mereka.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          description: "Daftar butir soal kuis",
          items: {
            type: Type.OBJECT,
            properties: {
              question: {
                type: Type.STRING,
                description: "Butir soal atau pertanyaan kuis kognitif."
              },
              options: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "Array berisi persis 4 opsi jawaban pilihan ganda (A, B, C, D)."
              },
              answerIndex: {
                type: Type.INTEGER,
                description: "Indeks jawaban yang benar dari deret opsi (0 untuk opsi pertama, sampai 3 untuk opsi terakhir)."
              },
              explanation: {
                type: Type.STRING,
                description: "Penjelasan ringkas dan mendidik mengapa opsi tersebut benar, ditulis dalam Bahasa Indonesia."
              }
            },
            required: ["question", "options", "answerIndex", "explanation"]
          }
        }
      }
    });

    const responseText = response.text;
    if (!responseText) {
      throw new Error("Model mengembalikan respon kuis kosong.");
    }

    const quizData = JSON.parse(responseText.trim());
    res.json({ quiz: quizData });
  } catch (error: any) {
    console.error("Kesalahan Pembuatan Kuis:", error);
    res.status(500).json({
      error: error.message || "Gagal membangkitkan kuis untuk topik ini."
    });
  }
});

// Configure Vite middleware or serve static assets based on environment
async function setupServer() {
  if (process.env.NODE_ENV !== "production") {
    console.log("Bootstraping server in DEVELOPMENT mode with dynamic Vite middleware...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Bootstraping server in PRODUCTION mode with static file assets...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[TanyaGuru AI Server] Berjalan pada http://localhost:${PORT}`);
  });
}

setupServer();
