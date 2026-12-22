import { initReservation } from './reservation/reservation.js';

const reservation = document.querySelector('[data-reservation]');
if (reservation) {
    initReservation(reservation);
}
