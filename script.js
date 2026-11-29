
// ==========================================
// SKILLSPHERE - MAIN JAVASCRIPT
// AI COACH + NOTES + QUIZ + STUDENT DASHBOARD
// ==========================================

const $ = (selector, parent = document) =>
  parent.querySelector(selector);

// ==========================================
// 1. MOBILE NAVIGATION
// ==========================================

const menuToggle = $("#menuToggle");
const mainNav = $("#mainNav");

if (menuToggle && mainNav) {
  menuToggle.addEventListener("click", () => {
    const isOpen = mainNav.classList.toggle("open");

    menuToggle.setAttribute("aria-expanded", String(isOpen));
    menuToggle.setAttribute(
      "aria-label",
      isOpen ? "Close navigation" : "Open navigation"
    );
  });

  mainNav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      mainNav.classList.remove("open");
      menuToggle.setAttribute("aria-expanded", "false");
    });
  });
}

// ==========================================
// 2. LIGHT / DARK THEME
// ==========================================

const themeToggle = $("#themeToggle");

function applyTheme(theme) {
  document.body.classList.toggle("light-theme", theme === "light");

  if (themeToggle) {
    themeToggle.textContent = theme === "light" ? "Dark" : "Light";
    themeToggle.setAttribute(
      "aria-label",
      theme === "light" ? "Switch to dark theme" : "Switch to light theme"
    );
  }
}

let savedTheme = "dark";

try {
  savedTheme = localStorage.getItem("skillsphereTheme") || "dark";
} catch (error) {
  console.warn("Theme storage unavailable.");
}

applyTheme(savedTheme);

if (themeToggle) {
  themeToggle.addEventListener("click", () => {
    const newTheme = document.body.classList.contains("light-theme")
      ? "dark"
      : "light";

    applyTheme(newTheme);

    try {
      localStorage.setItem("skillsphereTheme", newTheme);
    } catch (error) {
      console.warn("Theme could not be saved.");
    }
  });
}

// ==========================================
// 3. CURRENT YEAR
// ==========================================

const currentYear = $("#currentYear");

if (currentYear) {
  currentYear.textContent = new Date().getFullYear();
}

// ==========================================
// 4. AI STUDENT COACH
// ==========================================

const chatForm = $("#chatForm");
const chatInput = $("#chatInput");
const chatMessages = $("#chatMessages");
const coachStatus = $("#coachStatus");
const clearChat = $("#clearChat");

function addChatMessage(messageText, role) {
  if (!chatMessages) return null;

  const message = document.createElement("div");
  message.className = role === "user"
  ? "chat-message user-message"
  : "chat-message bot-message";

  const avatar = document.createElement("div");
  avatar.className = "message-avatar";
  avatar.textContent = role === "user" ? "👤" : "🤖";

  const bubble = document.createElement("div");
  bubble.className = "message-bubble";
  bubble.textContent = messageText;

  message.append(avatar, bubble);
  chatMessages.appendChild(message);

  chatMessages.scrollTop = chatMessages.scrollHeight;

  return message;
}

async function askCoach(question) {
  if (coachStatus) {
    coachStatus.textContent = "Connecting to AI...";
  }

  try {
    const response = await fetch("https://skillsphere-1fzr.onrender.com/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ question })
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      if (coachStatus) {
        coachStatus.textContent = "AI backend error";
      }

      return data.error || `Server error: ${response.status}`;
    }

    if (!data.answer || typeof data.answer !== "string") {
      if (coachStatus) {
        coachStatus.textContent = "Empty AI response";
      }

      return "AI se readable answer nahi mila. Dobara try karo.";
    }

    if (coachStatus) {
      coachStatus.textContent = "AI connected";
    }

    return data.answer.trim();

  } catch (error) {
    console.error("AI Coach error:", error);

    if (coachStatus) {
      coachStatus.textContent = "Connection failed";
    }

    return "Server se connection nahi ho paya. Server check karo.";
  }
}

async function submitCoachQuestion(question) {
  if (!question || !chatInput || !chatMessages) return;

  addChatMessage(question, "user");

  chatInput.value = "";
  chatInput.disabled = true;

  const waiting = addChatMessage("Soch raha hoon...", "bot");
  const sendButton = $('button[type="submit"]', chatForm);

  if (sendButton) {
    sendButton.disabled = true;
  }

  try {
    const answer = await askCoach(question);

    if (waiting) {
      const bubble = $(".message-bubble", waiting);

      if (bubble) {
        bubble.textContent = answer;
      }
    }

  } catch (error) {
    console.error(error);

    if (waiting) {
      const bubble = $(".message-bubble", waiting);

      if (bubble) {
        bubble.textContent = "Unexpected error. Dobara try karo.";
      }
    }

  } finally {
    chatInput.disabled = false;

    if (sendButton) {
      sendButton.disabled = false;
    }

    chatInput.focus();
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }
}

if (chatForm && chatInput && chatMessages) {
  chatForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const question = chatInput.value.trim();

    if (question) {
      submitCoachQuestion(question);
    }
  });
}

// Suggested AI questions

document.querySelectorAll(".suggestion").forEach((button) => {
  button.addEventListener("click", () => {
    const question = button.dataset.prompt;

    if (question && chatInput && !chatInput.disabled) {
      chatInput.value = question;
      chatInput.focus();
    }
  });
});

// Clear AI chat

if (clearChat && chatMessages) {
  clearChat.addEventListener("click", () => {
    chatMessages.innerHTML = "";

    addChatMessage(
      "Chat clear ho gayi! Apna next learning question poochho.",
      "bot"
    );
  });
}

// ==========================================
// 5. SKILLSPHERE NOTES
// ==========================================

const noteTitle = $("#noteTitle");
const noteContent = $("#noteContent");
const saveNote = $("#saveNote");
const notesList = $("#notesList");
const noteStatus = $("#noteStatus");

let notes = [];

try {
  notes = JSON.parse(
    localStorage.getItem("skillsphereNotes") || "[]"
  );

  if (!Array.isArray(notes)) {
    notes = [];
  }
} catch (error) {
  console.error("Notes loading error:", error);
  notes = [];
}

function saveNotesToStorage() {
  try {
    localStorage.setItem("skillsphereNotes", JSON.stringify(notes));
    return true;
  } catch (error) {
    console.error("Notes saving error:", error);
    return false;
  }
}

function renderNotes() {
  if (!notesList) return;

  notesList.innerHTML = "";

  if (notes.length === 0) {
    const emptyMessage = document.createElement("p");
    emptyMessage.textContent = "Abhi koi notes saved nahi hain.";
    notesList.appendChild(emptyMessage);
    return;
  }

  notes.forEach((note, index) => {
    const item = document.createElement("div");
    item.className = "note-item";

    const title = document.createElement("h3");
    title.textContent = note.title || "Untitled";

    const content = document.createElement("p");
    content.textContent = note.content || "";

    const remove = document.createElement("button");
    remove.textContent = "Delete";
    remove.type = "button";
    remove.className = "note-delete";

    remove.addEventListener("click", () => {
      const previousNotes = [...notes];

      notes.splice(index, 1);

      if (!saveNotesToStorage()) {
        notes = previousNotes;

        if (noteStatus) {
          noteStatus.textContent = "Note delete nahi ho paya.";
        }

        return;
      }

      renderNotes();

      if (noteStatus) {
        noteStatus.textContent = "Note deleted.";
      }
    });

    item.append(title, content, remove);
    notesList.appendChild(item);
  });
}

if (saveNote && noteTitle && noteContent && notesList) {
  saveNote.addEventListener("click", () => {
    const title = noteTitle.value.trim();
    const content = noteContent.value.trim();

    if (!title && !content) {
      if (noteStatus) {
        noteStatus.textContent = "Pehle note likho.";
      }

      return;
    }

    notes.push({ title, content });

    if (!saveNotesToStorage()) {
      notes.pop();

      if (noteStatus) {
        noteStatus.textContent = "Note save nahi ho paya.";
      }

      return;
    }

    noteTitle.value = "";
    noteContent.value = "";

    if (noteStatus) {
      noteStatus.textContent = "Note saved!";
    }

    renderNotes();
  });

  renderNotes();
}

// ==========================================
// 6. MAIN SKILLSPHERE QUIZ
// ==========================================

const mainQuizQuestions = [
  {
    question: "Which language gives a webpage its structure?",
    options: ["CSS", "HTML", "JavaScript", "Python"],
    answer: "HTML"
  },
  {
    question: "Which language styles a webpage?",
    options: ["HTML", "CSS", "SQL", "Python"],
    answer: "CSS"
  },
  {
    question: "Which language adds interactivity to webpages?",
    options: ["JavaScript", "HTML", "CSS", "XML"],
    answer: "JavaScript"
  },
  {
    question: "Which HTML tag creates a paragraph?",
    options: ["<h1>", "<p>", "<br>", "<img>"],
    answer: "<p>"
  },
  {
    question: "Which CSS property changes text color?",
    options: ["font-size", "background", "color", "margin"],
    answer: "color"
  }
];

let mainQuizIndex = 0;
let mainQuizScore = 0;
let mainQuizAnswered = false;

const quizQuestion = $("#quizQuestion");
const quizCount = $("#quizCount");
const quizProgress = $("#quizProgress");
const quizFeedback = $("#quizFeedback");
const quizOptions = $("#quizOptions");
const nextQuestion = $("#nextQuestion");

function renderMainQuiz() {
  if (
    !quizQuestion ||
    !quizCount ||
    !quizProgress ||
    !quizFeedback ||
    !quizOptions ||
    !nextQuestion
  ) {
    return;
  }

  const question = mainQuizQuestions[mainQuizIndex];

  quizQuestion.textContent = question.question;

  quizCount.textContent =
    `QUESTION ${mainQuizIndex + 1} / ${mainQuizQuestions.length}`;

  quizProgress.style.width =
    `${(mainQuizIndex / mainQuizQuestions.length) * 100}%`;

  quizFeedback.textContent = "Choose the best answer to continue.";

  quizOptions.innerHTML = "";

  question.options.forEach((option) => {
    const button = document.createElement("button");

    button.type = "button";
    button.className = "quiz-option";
    button.textContent = option;

    button.addEventListener("click", () => {
      checkMainAnswer(option, button);
    });

    quizOptions.appendChild(button);
  });

  mainQuizAnswered = false;
  nextQuestion.disabled = true;
  nextQuestion.textContent = "Next question →";
}

function checkMainAnswer(selected, selectedButton) {
  if (mainQuizAnswered) return;

  mainQuizAnswered = true;

  const question = mainQuizQuestions[mainQuizIndex];
  const buttons = quizOptions.querySelectorAll("button");

  buttons.forEach((button) => {
    button.disabled = true;

    if (button.textContent === question.answer) {
      button.classList.add("correct");
    }
  });

  if (selected === question.answer) {
    mainQuizScore++;
    quizFeedback.textContent = "Correct! Great job! 🎉";
  } else {
    selectedButton.classList.add("incorrect");

    quizFeedback.textContent =
      `Not quite! Correct answer: ${question.answer}`;
  }

  quizProgress.style.width =
    `${((mainQuizIndex + 1) / mainQuizQuestions.length) * 100}%`;

  nextQuestion.disabled = false;
}

function completeMainQuiz() {
  quizQuestion.textContent = "Quiz completed! 🎉";
  quizOptions.innerHTML = "";
  quizCount.textContent = "COMPLETED";
  quizProgress.style.width = "100%";

  quizFeedback.textContent =
    `Your score: ${mainQuizScore} / ${mainQuizQuestions.length}`;

  nextQuestion.textContent = "Play again ↻";
  nextQuestion.disabled = false;
  mainQuizAnswered = false;
}

function resetMainQuiz() {
  mainQuizIndex = 0;
  mainQuizScore = 0;
  mainQuizAnswered = false;

  renderMainQuiz();
}

if (nextQuestion) {
  nextQuestion.addEventListener("click", () => {
    if (mainQuizIndex >= mainQuizQuestions.length) {
      resetMainQuiz();
      return;
    }

    if (!mainQuizAnswered) return;

    mainQuizIndex++;

    if (mainQuizIndex >= mainQuizQuestions.length) {
      completeMainQuiz();
      return;
    }

    renderMainQuiz();
  });
}

if (quizQuestion && quizOptions) {
  renderMainQuiz();
}

// ==========================================
// 7. STUDENT DASHBOARD
// ==========================================

const dashboardGoals = document.querySelectorAll(
  "#dashboardGoals [data-goal]"
);

const dashboardProgressText = $("#dashboardProgressText");
const dashboardProgressBar = $("#dashboardProgressBar");
const dashboardStreak = $("#dashboardStreak");
const dashboardReset = $("#dashboardReset");
const dashboardSaveStatus = $("#dashboardSaveStatus");

const DASHBOARD_STORAGE_KEY = "skillsphereDashboard";

function getTodayDate() {
  const now = new Date();

  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getYesterdayDate() {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);

  const year = yesterday.getFullYear();
  const month = String(yesterday.getMonth() + 1).padStart(2, "0");
  const day = String(yesterday.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function loadDashboardData() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(DASHBOARD_STORAGE_KEY) || "{}"
    );

    return {
      date: saved.date || getTodayDate(),
      goals: saved.goals || {},
      streak: Number(saved.streak) || 0,
      lastCompletedDate: saved.lastCompletedDate || ""
    };

  } catch (error) {
    console.error("Dashboard loading error:", error);

    return {
      date: getTodayDate(),
      goals: {},
      streak: 0,
      lastCompletedDate: ""
    };
  }
}

let dashboardData = loadDashboardData();

function saveDashboardData() {
  try {
    localStorage.setItem(
      DASHBOARD_STORAGE_KEY,
      JSON.stringify(dashboardData)
    );

    if (dashboardSaveStatus) {
      dashboardSaveStatus.textContent = "Progress saved automatically.";
    }

  } catch (error) {
    console.error("Dashboard saving error:", error);

    if (dashboardSaveStatus) {
      dashboardSaveStatus.textContent = "Progress save nahi ho paya.";
    }
  }
}

function updateDashboard() {
  if (!dashboardGoals.length) return;

  const completed = [...dashboardGoals].filter(
    (goal) => goal.checked
  ).length;

  const total = dashboardGoals.length;
  const percentage = total ? (completed / total) * 100 : 0;

  if (dashboardProgressText) {
    dashboardProgressText.textContent =
      `${completed} of ${total} goals completed`;
  }

  if (dashboardProgressBar) {
    dashboardProgressBar.style.width = `${percentage}%`;
  }

  if (dashboardStreak) {
    dashboardStreak.textContent =
      `${dashboardData.streak} day streak`;
  }

  dashboardGoals.forEach((goal) => {
    const label = goal.closest(".dashboard-goal");

    if (label) {
      label.classList.toggle("goal-completed", goal.checked);
    }
  });

  saveDashboardData();
}

function loadDashboardGoals() {
  const today = getTodayDate();

  if (dashboardData.date !== today) {
    dashboardData.date = today;
    dashboardData.goals = {};
  }

  dashboardGoals.forEach((goal) => {
    const goalName = goal.dataset.goal;

    goal.checked = Boolean(dashboardData.goals[goalName]);

    goal.addEventListener("change", () => {
      dashboardData.goals[goalName] = goal.checked;

      const allCompleted = [...dashboardGoals].every(
        (item) => item.checked
      );

      if (
        allCompleted &&
        dashboardData.lastCompletedDate !== today
      ) {
        if (dashboardData.lastCompletedDate === getYesterdayDate()) {
          dashboardData.streak++;
        } else {
          dashboardData.streak = 1;
        }

        dashboardData.lastCompletedDate = today;
      }

      updateDashboard();
    });
  });

  updateDashboard();
}

if (dashboardGoals.length) {
  loadDashboardGoals();
}

if (dashboardReset) {
  dashboardReset.addEventListener("click", () => {
    dashboardGoals.forEach((goal) => {
      goal.checked = false;
      dashboardData.goals[goal.dataset.goal] = false;
    });

    updateDashboard();

    if (dashboardSaveStatus) {
      dashboardSaveStatus.textContent = "Today's checklist reset.";
    }
  });
}

// ==========================================
// 8. LEARNING HUB LESSON NAVIGATION
// ==========================================

function showLesson(skill) {
  const lessonPages = {
    HTML: "/html-tutorial.html",
    CSS: "/css-tutorial.html",
    JavaScript: "/javascript-tutorial.html"
  };

  if (lessonPages[skill]) {
    window.location.href = lessonPages[skill];
  }
}

// ==========================================
// 9. REVEAL ANIMATIONS
// ==========================================

function revealSections() {
  const revealElements = document.querySelectorAll(".reveal");

  if (!("IntersectionObserver" in window)) {
    revealElements.forEach((element) => {
      element.classList.add("is-visible");
    });

    return;
  }

  const observer = new IntersectionObserver(
    (entries, observerInstance) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observerInstance.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.05 }
  );

  revealElements.forEach((element) => {
    observer.observe(element);
  });
}

revealSections();

console.log("SkillSphere JavaScript loaded successfully!");
