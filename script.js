// استيراد حزم ومكتبات الفايربيز الأساسية المخصصة لسيرفرك بكفاءة كاملة وعالية
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getFirestore, collection, addDoc, setDoc, doc, deleteDoc, query, orderBy, limit, onSnapshot, getDoc, updateDoc } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

// تهيئة إعدادات سيرفر الفايربيز المفتوح والمؤمن تماماً للكلان
const firebaseConfig = {
  apiKey: "AIzaSyDmF4bCUO1RPmbEDR64...", 
  authDomain: "valor-23408.firebaseapp.com",
  projectId: "valor-23408",
  storageBucket: "valor-23408.appspot.com",
  messagingSenderId: "416287698596",
  appId: "1:416287698596:web:..."
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// المتغيرات التشغيلية المؤقتة للجلسات الرقمية والأعضاء
let currentUserId = "";
let currentUsername = "";
let currentUserRole = "member";

// العناصر الرسومية المحددة من الواجهة
const loginScreen = document.getElementById("login-screen");
const mainScreen = document.getElementById("main-screen");
const btnLogin = document.getElementById("btn-login");
const btnSend = document.getElementById("btn-send");
const inputUsername = document.getElementById("username");
const inputGameId = document.getElementById("game-id");
const inputAccessCode = document.getElementById("access-code");
const chatMessages = document.getElementById("chat-messages");
const userDisplay = document.getElementById("user-display");
const userTag = document.getElementById("user-tag");

// عناصر إدارة واختيار التفاعلات السريعة للإيموجي
const emojiPickerPopup = document.getElementById("emoji-picker-popup");
let activeMessageIdForReaction = null;

// إلغاء وإخفاء نافذة التفاعلات تلقائياً عند النقر في أي مساحة فارغة
document.addEventListener("click", () => {
  emojiPickerPopup.classList.add("hidden");
});

// 💀 التحكم التلقائي وإخفاء واجهة التحميل (Splash Screen) بعد انتهاء المؤقت الرسومي
window.addEventListener("load", () => {
  const splash = document.getElementById("splash-screen");
  setTimeout(() => {
    splash.classList.add("fade-out");
  }, 2200); // 2.2 ثانية كافية لعرض هيبة شعار الجمجمة وشريط التحميل الرقمي
});

// فحص الجلسات والاتصالات المحلية المحفوظة مسبقاً بجهاز المستخدم
window.addEventListener("DOMContentLoaded", () => {
  const savedUserId = localStorage.getItem("valor_user_id");
  const savedUsername = localStorage.getItem("valor_username");
  const savedRole = localStorage.getItem("valor_user_role");

  if (savedUserId && savedUsername && savedRole) {
    currentUserId = savedUserId; currentUsername = savedUsername; currentUserRole = savedRole;
    setupUserSession();
  }
});

// ميكانيكية التنقل اللحظي بين التبويبات وأقسام السيرفر للهواتف والحواسب
const navTriggers = document.querySelectorAll(".menu-item, .bottom-nav-item");
const subPanels = document.querySelectorAll(".sub-panel");

navTriggers.forEach(trigger => {
  trigger.addEventListener("click", (e) => {
    e.preventDefault();
    const targetPanel = trigger.getAttribute("data-target");
    navTriggers.forEach(t => t.classList.remove("active"));
    subPanels.forEach(p => p.classList.remove("active-panel"));
    
    document.querySelectorAll(`[data-target="${targetPanel}"]`).forEach(t => t.classList.add("active"));
    document.getElementById(targetPanel).classList.add("active-panel");
    
    if(targetPanel === "panel-chat") {
      chatMessages.scrollTop = chatMessages.scrollHeight;
    }
  });
});

// معالجة عمليات دخول المقاتلين وتأكيد هوية قائد الكلان الرقمية
btnLogin.addEventListener("click", async () => {
  const username = inputUsername.value.trim();
  const gameId = inputGameId.value.trim();
  const code = inputAccessCode.value.trim();

  if (!username || !gameId || !code) return alert("الرجاء استكمال الحقول الأمنية لدخول السيرفر!");
  
  if (code === "707090") { // رمز التحقق المشفر الخاص بك كقائد أعلى للكلان
    saveSession(gameId, username, "leader"); setupUserSession(); return;
  }

  try {
    const codeRef = doc(db, "invite_codes", code);
    const codeSnap = await getDoc(codeRef);
    if (codeSnap.exists() && codeSnap.data().status === "active") {
      saveSession(gameId, username, "member");
      await setDoc(doc(db, "members", gameId), { username: username, game_id: gameId, role: "member" });
      await deleteDoc(codeRef);
      setupUserSession();
    } else { alert("رمز الانتساب غير صحيح أو تم استهلاكه من مقاتل آخر!"); }
  } catch (e) { console.error("فشل التحقق: ", e); }
});

function saveSession(id, name, role) {
  currentUserId = id; currentUsername = name; currentUserRole = role;
  localStorage.setItem("valor_user_id", id);
  localStorage.setItem("valor_username", name);
  localStorage.setItem("valor_user_role", role);
}

function setupUserSession() {
  userDisplay.innerText = currentUsername;
  document.getElementById("prof-name").innerText = currentUsername;
  document.getElementById("prof-id").innerText = `ID: ${currentUserId}`;
  
  if (currentUserRole === "leader") {
    userTag.innerText = "القائد العام";
    document.getElementById("menu-leader-only").classList.remove("hidden");
    document.getElementById("bottom-leader-only").classList.remove("hidden");
    listenToMembersForAdmin();
  } else {
    userTag.innerText = "مقاتل الكلان";
    onSnapshot(doc(db, "members", currentUserId), (docSnap) => {
      if (docSnap.exists()) {
        currentUserRole = docSnap.data().role;
        localStorage.setItem("valor_user_role", currentUserRole);
      } else { logoutAction(); }
    });
  }

  loginScreen.classList.remove("active"); mainScreen.classList.add("active");
  listenToMessages(); listenToLiveAlerts(); populateClanMembersDropdown(); listenToChallenges();
}

// 🌟 نظام جلب الرسائل بالشات والتعديل الفخم لإضافة نظام التفاعلات بالإيموجي الذكي
function listenToMessages() {
  const q = query(collection(db, "chats"), orderBy("timestamp", "asc"));
  onSnapshot(q, (snapshot) => {
    chatMessages.innerHTML = "";
    const now = new Date();
    const cycleMs = 15 * 24 * 60 * 60 * 1000; // ميكانيكية الـ 15 يوماً للتصفير التلقائي
    let earliestTime = null;

    snapshot.forEach((msgDoc) => {
      const data = msgDoc.data();
      const msgId = msgDoc.id;
      const msgTime = data.timestamp?.toDate();
      if (!msgTime) return;

      if ((now - msgTime) > cycleMs) return;
      if (!earliestTime || msgTime < earliestTime) earliestTime = msgTime;

      const isMe = data.game_id === currentUserId;
      const msgWrapper = document.createElement("div");
      msgWrapper.classList.add("msg-wrapper");
      if (isMe) msgWrapper.classList.add("me");

      // بناء وتجهيز شريط التفاعلات المحفوظة للرسالة بالفايرستور
      let reactionsHtml = '<div class="msg-reactions">';
      if (data.reactions) {
        Object.entries(data.reactions).forEach(([emoji, count]) => {
          if (count > 0) {
            reactionsHtml += `<span class="reaction-badge">${emoji} <span>${count}</span></span>`;
          }
        });
      }
      reactionsHtml += '</div>';

      msgWrapper.innerHTML = `
        <div class="msg-meta">${data.username}</div>
        <div class="msg-box"><p>${data.message_text}</p></div>
        ${reactionsHtml}
      `;

      // ⚡ تفعيل إظهار لوحة التفاعلات المنبثقة فور النقر على فقاعة الرسالة
      msgWrapper.addEventListener("click", (e) => {
        e.stopPropagation();
        activeMessageIdForReaction = msgId;
        emojiPickerPopup.style.left = `${e.clientX}px`;
        emojiPickerPopup.style.top = `${e.clientY - 15}px`;
        emojiPickerPopup.classList.remove("hidden");
      });

      chatMessages.appendChild(msgWrapper);
    });

    chatMessages.scrollTop = chatMessages.scrollHeight;
    manageChatCountdownInline(earliestTime, cycleMs);
  });
}

// معالجة اختيار الإيموجي وحفظ التفاعل التراكمي وتحديثه تلقائياً في السيرفر الفايربيز للكلان
document.querySelectorAll(".emoji-option").forEach(emojiEl => {
  emojiEl.addEventListener("click", async () => {
    const selectedEmoji = emojiEl.innerText;
    if (!activeMessageIdForReaction) return;

    const docRef = doc(db, "chats", activeMessageIdForReaction);
    try {
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const currentData = docSnap.data();
        let reactions = currentData.reactions || {};
        reactions[selectedEmoji] = (reactions[selectedEmoji] || 0) + 1;
        await updateDoc(docRef, { reactions: reactions });
      }
    } catch (err) { console.error("خطأ تحديث تفاعل الإيموجي: ", err); }
  });
});

// إرسال وتأمين دفق الرسائل الجديدة
async function sendMessage() {
  const input = document.getElementById("message-text");
  const text = input.value.trim();
  if (!text) return;
  try {
    await addDoc(collection(db, "chats"), { game_id: currentUserId, username: currentUsername, message_text: text, timestamp: new Date(), reactions: {} });
    input.value = "";
  } catch (e) { console.error("خطأ إرسال الشات: ", e); }
}
btnSend.addEventListener("click", sendMessage);
document.getElementById("message-text").addEventListener("keypress", (e) => { if (e.key === "Enter") sendMessage(); });

// ⏱️ ميكانيكية إظهار العداد الدقيق للتصفير اللحظي بشكل مدمج وغير مأخوذ من مساحة الهواتف
function manageChatCountdownInline(earliestTime, cycleMs) {
  const inlineBadge = document.getElementById("chat-countdown-inline");
  const inlineText = document.getElementById("countdown-inline-text");
  if (!earliestTime) return inlineBadge.classList.add("hidden");

  const timeRemaining = cycleMs - (new Date() - earliestTime);
  if (timeRemaining <= 0) return inlineBadge.classList.add("hidden");

  const days = Math.ceil(timeRemaining / (1000 * 60 * 60 * 24));
  inlineBadge.classList.remove("hidden");
  inlineText.innerText = `تصفير تلقائي بعد ${days} يوم`;
}

// بقية السيرفرات والوظائف الإدارية والتحديات دون إنقاص أي سطر برميجي لضمان الأمان
async function populateClanMembersDropdown() {
  const select = document.getElementById("challenge-target-member");
  onSnapshot(collection(db, "members"), (snap) => {
    select.innerHTML = '<option value="">-- اختر لاعب متصل --</option>';
    snap.forEach(d => {
      if(d.id !== currentUserId) {
        select.innerHTML += `<option value="${d.id}">${d.data().username}</option>`;
      }
    });
  });
}

document.getElementById("btn-submit-challenge").addEventListener("click", async () => {
  const targetId = document.getElementById("challenge-target-member").value;
  const type = document.getElementById("challenge-type").value;
  const note = document.getElementById("challenge-note").value.trim();
  if(!targetId) return alert("الرجاء اختيار خصم مستهدف أولاً!");
  try {
    await addDoc(collection(db, "challenges"), { challenger_id: currentUserId, challenger_name: currentUsername, target_id: targetId, type: type, note: note, status: "pending", timestamp: new Date() });
    alert("تم بث تحديك العسكري بنجاح في الجدول!");
  } catch(e){console.error(e);}
});

function listenToChallenges() {
  const container = document.getElementById("active-challenges-list");
  onSnapshot(query(collection(db, "challenges"), orderBy("timestamp", "desc")), (snap) => {
    container.innerHTML = "";
    snap.forEach(d => {
      const c = d.data();
      const div = document.createElement("div"); div.className = "alert-item";
      div.style.borderRightColor = "var(--accent-purple)";
      div.innerHTML = `<h4>⚔️ طلب قتال من ${c.challenger_name}</h4><p>النوع: ${c.type} | ملاحظة: ${c.note || "لا يوجد"}</p>`;
      container.appendChild(div);
    });
  });
}

function listenToLiveAlerts() {
  const container = document.getElementById("alerts-live-container");
  onSnapshot(query(collection(db, "alerts"), orderBy("timestamp", "desc"), limit(20)), (snap) => {
    container.innerHTML = "";
    snap.forEach(d => {
      const a = d.data();
      const div = document.createElement("div"); div.className = "alert-item";
      div.innerHTML = `<h4>📢 ${a.title}</h4><p>${a.message}</p>`;
      container.appendChild(div);
    });
  });
}

// سكريبت توليد الرموز السرية وإدارة رتب السيرفر للقائد
if (document.getElementById("btn-generate-code")) {
  document.getElementById("btn-generate-code").addEventListener("click", async () => {
    const newCode = Math.floor(100000 + Math.random() * 900000).toString();
    try {
      await setDoc(doc(db, "invite_codes", newCode), { status: "active", created_at: new Date() });
      document.getElementById("generated-code-display").innerText = newCode;
    } catch (e) { console.error(e); }
  });
}

function listenToMembersForAdmin() {
  const tbody = document.getElementById("admin-members-rows");
  if(!tbody) return;
  onSnapshot(collection(db, "members"), (snap) => {
    tbody.innerHTML = "";
    snap.forEach(d => {
      const m = d.data();
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${m.username}</td>
        <td><span class="badge vip">${m.role}</span></td>
        <td><button class="logout-btn" style="padding:5px 10px; font-size:0.75rem;" onclick="window.kickMember('${d.id}')">طرد اللاعب</button></td>
      `;
      tbody.appendChild(tr);
    });
  });
}

window.kickMember = async function(id) {
  if(confirm("هل أنت متأكد من طرد هذا اللاعب وإلغاء صلاحية دخوله السيرفر؟")) {
    await deleteDoc(doc(db, "members", id));
  }
}

const logoutTriggers = document.querySelectorAll(".btn-trigger-logout");
logoutTriggers.forEach(t => t.addEventListener("click", () => { localStorage.clear(); location.reload(); }));