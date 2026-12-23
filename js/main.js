import { initReservation } from './reservation/reservation.js';
import { initHeader } from './header.js';

const header = document.querySelector('.header');
if (header) initHeader(header);

const reservation = document.querySelector('[data-reservation]');
if (reservation) {
    initReservation(reservation);
}
