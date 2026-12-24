import { initReservation } from './reservation/reservation.js';
import { initHeader } from './header.js';
import { initRooms } from './rooms.js';

const header = document.querySelector('.header');
const reservation = document.querySelector('[data-reservation]');
const booking = reservation && initReservation(reservation);
if (header) initHeader(header, booking);

const rooms = document.querySelector('.rooms');
if (rooms) initRooms(rooms);
