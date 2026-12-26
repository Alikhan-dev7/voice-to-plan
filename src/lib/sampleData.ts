import { AIPlan, StoredWorkspace, aiPlanToEditable, EditablePlan } from "./schema";

export const SAMPLE_AI_PLAN: AIPlan = {
  transcript:
    "Okay so aaj shaam tak Data Structures assignment submit karni hai — bohat zaroori hai. Kal subah 10 baje Dr. Ahmed ke saath lab meeting hai. Ammi ko 6 baje call karna yaad rakhna aur Bilal ko message kar dena ke 'Bhai main 15 minute late aaunga'. Oh aur ek idea aya tha ke final year project mein voice reminders ka Urdu support add karein. Printer ke cartridges bhi lene hain kisi din.",
  tasks: [
    {
      title: "Submit Data Structures assignment",
      due_date: "2026-12-23",
      time: null,
      priority: "high",
    },
    {
      title: "Attend lab meeting with Dr. Ahmed",
      due_date: "2026-12-24",
      time: "10:00",
      priority: null,
    },
    {
      title: "Buy printer cartridges",
      due_date: null,
      time: null,
      priority: null,
    },
  ],
  reminders: [
    {
      title: "Call Ammi",
      date: "2026-12-23",
      time: "18:00",
    },
  ],
  ideas: [
    "Add Urdu language support for voice reminders in the final year project",
  ],
  message_drafts: [
    {
      recipient: "Bilal",
      message: "Bhai, main 15 minute late aaunga.",
    },
  ],
  questions: [
    "What exact deadline time today is the Data Structures assignment due?",
    "When would you like to buy the printer cartridges?",
    "Which day should the message to Bilal be sent?",
  ],
};

export function getSampleEditablePlan(): EditablePlan {
  return aiPlanToEditable(SAMPLE_AI_PLAN);
}

export const SAMPLE_WORKSPACE: StoredWorkspace = {
  version: 1,
  tasks: [
    {
      id: "sample-t1",
      title: "Review lecture slides for quiz",
      due_date: "2026-12-23",
      time: "20:00",
      priority: "high",
      completed: false,
      createdAt: "2026-12-22T18:00:00.000Z",
    },
    {
      id: "sample-t2",
      title: "Email internship supervisor",
      due_date: "2026-12-24",
      time: null,
      priority: "medium",
      completed: false,
      createdAt: "2026-12-22T18:00:00.000Z",
    },
    {
      id: "sample-t3",
      title: "Pick up groceries on the way home",
      due_date: "2026-12-23",
      time: null,
      priority: null,
      completed: true,
      createdAt: "2026-12-22T15:00:00.000Z",
    },
  ],
  reminders: [
    {
      id: "sample-r1",
      title: "Pay electricity bill",
      date: "2026-12-25",
      time: "11:00",
      completed: false,
      createdAt: "2026-12-22T18:00:00.000Z",
    },
  ],
  ideas: [
    {
      id: "sample-i1",
      text: "Keep a weekend checklist template for meal prep and laundry",
      createdAt: "2026-12-22T18:00:00.000Z",
    },
  ],
  drafts: [
    {
      id: "sample-d1",
      recipient: "Saad",
      message: "Assalam o Alaikum Saad, kal library mein 2 baje milte hain group project ke liye?",
      createdAt: "2026-12-22T18:00:00.000Z",
    },
  ],
  lastQuestions: [],
};
