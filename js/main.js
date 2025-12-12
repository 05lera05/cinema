function init() {
  const dateEl = document.getElementById("session-date");
  const timeEl = document.getElementById("session-time");
  const hallEl = document.getElementById("hall");
  const ticketsSection = document.getElementById("tickets");
  const ticketsList = document.getElementById("tickets-list");
  const continueBtn = document.getElementById("continue-btn");
  const buyAllBtn = document.getElementById("buy-all-btn");

  const overlay = document.getElementById("overlay");
  const gapModal = document.getElementById("gap-modal");
  const gapModalClose = document.getElementById("gap-modal-close");

  const buyAllModal = document.getElementById("buy-all-modal");
  const buyAllContinue = document.getElementById("buy-all-continue");
  const buyAllCancel = document.getElementById("buy-all-cancel");

  /* ---------- Дата и время сеанса ---------- */

  const now = new Date();
  const dateFormatter = new Intl.DateTimeFormat("ru-RU", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
  dateEl.textContent = dateFormatter.format(now);

  const times = ["10:40", "13:10", "15:40", "18:20", "20:35", "23:00"];
  const randomTime = times[Math.floor(Math.random() * times.length)];
  timeEl.textContent = randomTime;

  /* ---------- Схема зала под Вариант 2 ---------- */

  // Кол-во мест в каждом ряду (1..7)
  // ряды 1–5: 6 мест, 6-й: 8 мест, 7-й: 12 мест
  const layout = [6, 6, 6, 6, 6, 8, 12];

  // Заранее "занятые" / неиспользуемые кресла (по желанию)
  // Можешь подставить свои, или оставить пустой массив []
  const takenSeats = [
      { row: 4, seat: 2 }, { row: 4, seat: 3 },
             { row: 7, seat: 5 }, { row: 7, seat: 6 },
             { row: 7, seat: 7 }, { row: 7, seat: 8 },
  ];

  layout.forEach((placesCount, rowIndex) => {
    const rowNumber = rowIndex + 1;
    const rowEl = document.createElement("div");
    rowEl.className = "hall__row";
    rowEl.dataset.row = rowNumber;

    for (let i = 1; i <= placesCount; i++) {
      const seat = document.createElement("button");
      seat.className = "seat seat--free"; // базовое свободное место
      seat.type = "button";
      seat.dataset.row = rowNumber;
      seat.dataset.seat = i;

      // В VIP-варианте все места одинаковые: type=vip, цена 1350
      seat.dataset.type = "vip";
      seat.dataset.price = "1350";

      // Проверяем, должно ли место быть "занятым"/недоступным
      const isTaken = takenSeats.some(
        (s) => s.row === rowNumber && s.seat === i
      );
      if (isTaken) {
        seat.classList.remove("seat--free");
        seat.classList.add("seat--taken");
      }

      seat.setAttribute("aria-label", `${rowNumber} ряд, место ${i}`);
      rowEl.appendChild(seat);
    }

    hallEl.appendChild(rowEl);
  });

  /* ---------- Обработчики ---------- */

  // Клик по местам (делегирование)
  hallEl.addEventListener("click", (event) => {
    const seat = event.target.closest(".seat");
    if (!seat) return;

    // "Занято" — не трогаем
    if (seat.classList.contains("seat--taken")) return;

    const row = Number(seat.dataset.row);
    const seatNumber = Number(seat.dataset.seat);

    // Снятие выбора
    if (seat.classList.contains("seat--selected")) {
      deselectSeat(seat);
      updateTickets();
      return;
    }

    // Проверяем правило "без промежутков"
    if (!canSelectSeat(hallEl, row, seatNumber)) {
      showModal(gapModal, overlay);
      return;
    }

    // Выбираем место
    selectSeat(seat);
    updateTickets();
  });

  // Удаление места из блока "Ваши места"
  ticketsList.addEventListener("click", (event) => {
    const removeBtn = event.target.closest(".tickets__remove");
    if (!removeBtn) return;

    const row = removeBtn.dataset.row;
    const seatNumber = removeBtn.dataset.seat;

    const seat = hallEl.querySelector(
      `.seat[data-row="${row}"][data-seat="${seatNumber}"]`
    );
    if (seat) {
      deselectSeat(seat);
      updateTickets();
    }
  });

  // Модалка "промежуток"
  gapModalClose.addEventListener("click", () => {
    hideModal(gapModal, overlay);
  });

  // Кнопка "Выкупить весь зал"
  buyAllBtn.addEventListener("click", () => {
    if (buyAllBtn.disabled) return;
    showModal(buyAllModal, overlay);
  });

  // Модалка "Выкупить весь зал" — логика внутри по заданию опциональна
  buyAllContinue.addEventListener("click", () => {
    hideModal(buyAllModal, overlay);
  });

  buyAllCancel.addEventListener("click", () => {
    hideModal(buyAllModal, overlay);
  });

  /* ---------- Вспомогательные функции ---------- */

  function selectSeat(seat) {
    seat.classList.add("seat--selected");
    seat.classList.remove("seat--free");
  }

  function deselectSeat(seat) {
    seat.classList.remove("seat--selected");
    if (!seat.classList.contains("seat--taken")) {
      seat.classList.add("seat--free");
    }
  }

  // Проверка "соседних мест" в одном ряду
  function canSelectSeat(hall, row, seatNumber) {
    const selectedInRow = Array.from(
      hall.querySelectorAll(`.seat[data-row="${row}"].seat--selected`)
    ).map((seat) => Number(seat.dataset.seat));

    const all = selectedInRow.concat(seatNumber).sort((a, b) => a - b);

    for (let i = 1; i < all.length; i++) {
      if (all[i] - all[i - 1] > 1) {
        // есть разрыв больше чем в 1 место
        return false;
      }
    }
    return true;
  }

  function updateTickets() {
    const selectedSeats = Array.from(
      hallEl.querySelectorAll(".seat--selected")
    ).map((seat) => ({
      row: Number(seat.dataset.row),
      seat: Number(seat.dataset.seat),
      type: seat.dataset.type,
      price: Number(seat.dataset.price),
    }));

    // Показ / скрытие блока
    if (selectedSeats.length === 0) {
      ticketsSection.classList.remove("tickets--visible");
    } else {
      ticketsSection.classList.add("tickets--visible");
    }

    ticketsList.innerHTML = "";
    let total = 0;

    selectedSeats.forEach((item) => {
      total += item.price;

      const rowEl = document.createElement("div");
      rowEl.className = "tickets__row";

      const placeText = document.createElement("div");
      placeText.textContent = `${item.row} ряд, ${item.seat} место`;

      const typeText = document.createElement("div");
      typeText.textContent = "VIP";

      const priceText = document.createElement("div");
      priceText.textContent = `Взрослый ${item.price} ₽`;

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "tickets__remove";
      removeBtn.textContent = "✕";
      removeBtn.dataset.row = String(item.row);
      removeBtn.dataset.seat = String(item.seat);

      rowEl.appendChild(placeText);
      rowEl.appendChild(typeText);
      rowEl.appendChild(priceText);
      rowEl.appendChild(removeBtn);

      ticketsList.appendChild(rowEl);
    });

    // Кнопка "Продолжить"
    if (selectedSeats.length === 0) {
      continueBtn.textContent = "Продолжить";
      continueBtn.disabled = true;
      continueBtn.classList.add("btn--disabled");
    } else {
      continueBtn.textContent = `Продолжить: ${total} ₽`;
      continueBtn.disabled = false;
      continueBtn.classList.remove("btn--disabled");
    }

    updateControls();
  }

  // Обновляем доступность кнопки "Выкупить весь зал"
  function updateControls() {
    const freeSeat = hallEl.querySelector(".seat--free");
    const hasFreeSeats = !!freeSeat;

    buyAllBtn.disabled = !hasFreeSeats;
    buyAllBtn.classList.toggle("btn--disabled", !hasFreeSeats);
  }

  function showModal(modal, overlayEl) {
    modal.classList.add("modal--visible");
    overlayEl.classList.add("overlay--visible");
  }

  function hideModal(modal, overlayEl) {
    modal.classList.remove("modal--visible");
    overlayEl.classList.remove("overlay--visible");
  }
}

document.addEventListener("DOMContentLoaded", init);
