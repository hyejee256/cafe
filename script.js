const menuHeading = document.getElementById("menu");
const menuLinks = document.querySelectorAll('a[href="#menu"]');

for (const link of menuLinks) {
  link.addEventListener("click", (event) => {
    if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      menuHeading.focus({ preventScroll: true });
    }
  });
}

const menuPreview = document.querySelector(".menu-preview");

if (typeof menuPreview.showModal === "function") {
  const photoSlot = menuPreview.querySelector(".menu-preview-photo");
  const previewName = document.getElementById("menu-preview-name");
  const previewPrice = document.getElementById("menu-preview-price");
  const closeButton = menuPreview.querySelector(".menu-preview-close");

  for (const card of document.querySelectorAll(".menu-card")) {
    const photo = card.querySelector("img");
    const name = card.querySelector("h3").textContent;
    const price = card.querySelector("p").textContent;
    const photoButton = document.createElement("button");
    photoButton.type = "button";
    photoButton.className = "menu-photo-button";
    photoButton.setAttribute("aria-label", `${name} 사진 크게 보기`);
    photoButton.setAttribute("aria-haspopup", "dialog");
    photo.before(photoButton);
    photoButton.append(photo);

    photoButton.addEventListener("click", () => {
      const largePhoto = new Image();
      largePhoto.src = photo.src;
      largePhoto.alt = photo.alt;
      photoSlot.replaceChildren(largePhoto);
      previewName.textContent = name;
      previewPrice.textContent = price;
      menuPreview.showModal();
    });
  }

  closeButton.addEventListener("click", () => menuPreview.close());

  menuPreview.addEventListener("click", (event) => {
    if (event.target === menuPreview) {
      menuPreview.close();
    }
  });
}

const reservation = document.querySelector(".reservation");
const reservationForm = reservation.querySelector(".reservation-form");
const reservationList = reservation.querySelector(".reservation-list");
const reservationEmpty = reservation.querySelector(".reservation-empty");
const reservationStatus = reservation.querySelector(".reservation-status");
const reservationCount = reservation.querySelector(".reservation-count");
const reservationListTitle = reservation.querySelector(".reservation-list-title");
const saveButton = reservationForm.querySelector('button[type="submit"]');
const cancelEditButton = reservationForm.querySelector(".reservation-cancel");
const nicknameInput = reservationForm.elements.namedItem("nickname");
const menuSelect = reservationForm.elements.namedItem("menu");
const quantityInput = reservationForm.elements.namedItem("quantity");
const pickupInput = reservationForm.elements.namedItem("pickup");
const reservationKey = "roastery-haru-reservation-notes";
const reservationFields = [nicknameInput, menuSelect, quantityInput, pickupInput];

let notes = [];
let editingNote = null;
let previousMenuOption = null;
try {
  const savedNotes = JSON.parse(localStorage.getItem(reservationKey) ?? "[]");
  if (Array.isArray(savedNotes)) {
    notes = savedNotes;
  }
} catch {
  // The form can open even when storage is unavailable.
}

function renderReservations() {
  reservationList.replaceChildren();
  reservationCount.textContent = `예약 ${notes.length}건`;
  reservationEmpty.hidden = notes.length > 0;

  for (const note of [...notes].reverse()) {
    const row = document.createElement("li");
    const details = document.createElement("span");
    details.textContent = `${note.menu} · ${note.quantity}개 · ${note.pickup || "시간 미정"}`;

    const actions = document.createElement("div");
    actions.className = "reservation-row-actions";
    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.className = "reservation-secondary";
    editButton.textContent = "고치기";
    editButton.addEventListener("click", () => editReservation(note));

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "reservation-secondary";
    deleteButton.textContent = "지우기";
    deleteButton.addEventListener("click", () => deleteReservation(note));

    actions.append(editButton, deleteButton);
    row.append(details, actions);
    reservationList.append(row);
  }
}

function saveReservations(updatedNotes) {
  try {
    localStorage.setItem(reservationKey, JSON.stringify(updatedNotes));
  } catch {
    reservationStatus.textContent = "저장하지 못했어요. 다시 눌러 주세요";
    return false;
  }

  notes = updatedNotes;
  renderReservations();
  return true;
}

function resetReservationForm() {
  editingNote = null;
  previousMenuOption?.remove();
  previousMenuOption = null;
  reservationForm.reset();
  cancelEditButton.hidden = true;
  saveButton.textContent = "메모 저장";

  for (const field of reservationFields) {
    field.removeAttribute("aria-invalid");
    document.getElementById(field.getAttribute("aria-describedby")).textContent = "";
  }
}

function editReservation(note) {
  resetReservationForm();
  editingNote = note;
  if (![...menuSelect.options].some((option) => option.value === note.menu)) {
    previousMenuOption = new Option(note.menu, note.menu);
    menuSelect.add(previousMenuOption);
  }
  nicknameInput.value = note.nickname;
  menuSelect.value = note.menu;
  quantityInput.value = note.quantity;
  pickupInput.value = note.pickup;
  saveButton.textContent = "변경 저장";
  cancelEditButton.hidden = false;
  reservationStatus.textContent = "";
  nicknameInput.focus();
}

function deleteReservation(note) {
  if (!window.confirm("정말 지울까요?")) {
    return;
  }
  if (saveReservations(notes.filter((savedNote) => savedNote !== note))) {
    if (editingNote === note) {
      resetReservationForm();
    }
    reservationStatus.textContent = "예약을 지웠어요.";
    reservationListTitle.focus();
  }
}

cancelEditButton.addEventListener("click", () => {
  resetReservationForm();
  reservationStatus.textContent = "";
  nicknameInput.focus();
});

function validateReservationField(field) {
  let message = "";
  if (field === nicknameInput) {
    const nickname = field.value.trim();
    if (!nickname) {
      message = "별명을 입력해 주세요.";
    } else if (nickname.length > 20) {
      message = "별명은 20자까지 입력할 수 있어요.";
    }
  } else if (field === menuSelect && !field.value) {
    message = "메뉴를 골라 주세요.";
  } else if (field === quantityInput && !field.validity.valid) {
    message = field.validity.badInput || field.value
      ? "개수는 1~10 사이의 정수로 입력해 주세요."
      : "개수를 입력해 주세요.";
  } else if (field === pickupInput && !field.validity.valid) {
    message = "찾을 시간을 확인해 주세요.";
  }

  document.getElementById(field.getAttribute("aria-describedby")).textContent = message;
  if (message) {
    field.setAttribute("aria-invalid", "true");
  } else {
    field.removeAttribute("aria-invalid");
  }
  return Boolean(message);
}

for (const field of reservationFields) {
  const refreshError = () => {
    if (field.hasAttribute("aria-invalid")) {
      validateReservationField(field);
    }
  };
  field.addEventListener("input", refreshError);
  field.addEventListener("change", refreshError);
}

reservationForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (saveButton.disabled) {
    return;
  }
  reservationStatus.textContent = "";

  const invalidFields = reservationFields.filter(validateReservationField);
  if (invalidFields.length) {
    invalidFields[0].focus();
    return;
  }

  const note = {
    nickname: nicknameInput.value.trim(),
    menu: menuSelect.value,
    quantity: quantityInput.valueAsNumber,
    pickup: pickupInput.value,
  };

  saveButton.disabled = true;
  const updatedNotes = notes.filter((savedNote) => savedNote !== editingNote);
  updatedNotes.push(note);
  if (saveReservations(updatedNotes)) {
    reservationStatus.textContent = editingNote ? "예약을 고쳤어요." : "메모를 저장했어요.";
    resetReservationForm();
  }
  window.setTimeout(() => { saveButton.disabled = false; }, 400);
});

renderReservations();
reservation.hidden = false;
