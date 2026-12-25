import { initHeader } from './header.js';
import { initBooking } from './booking.js';

const header = document.querySelector('.header');
if (header) initHeader(header);

const panel = document.querySelector('#booking');
if (panel) initBooking(panel);
