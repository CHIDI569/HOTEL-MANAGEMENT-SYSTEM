// API Base URL
const API_BASE_URL = 'http://localhost:5000/api';

// Global state
let currentSection = 'dashboard';
let guests = [];
let rooms = [];
let reservations = [];

// DOM Content Loaded
document.addEventListener('DOMContentLoaded', function () {
    initializeApp();
    setupEventListeners();
    loadDashboard();
});

function initializeApp() {
    // Load initial data
    loadRooms();
    loadGuests();
    loadReservations();

    // Set minimum dates for reservation
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('check-in-date').min = today;
    document.getElementById('check-out-date').min = today;
}

function setupEventListeners() {
    // Navigation
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', function (e) {
            e.preventDefault();
            const section = this.getAttribute('data-section');
            showSection(section);
        });
    });

    // Hamburger menu for mobile
    const hamburger = document.querySelector('.hamburger');
    const navMenu = document.querySelector('.nav-menu');

    hamburger.addEventListener('click', function () {
        hamburger.classList.toggle('active');
        navMenu.classList.toggle('active');
    });

    // Close mobile menu when clicking on a link
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', () => {
            hamburger.classList.remove('active');
            navMenu.classList.remove('active');
        });
    });

    // Date validation for reservations
    document.getElementById('check-in-date').addEventListener('change', function () {
        const checkOutDate = document.getElementById('check-out-date');
        checkOutDate.min = this.value;
        if (checkOutDate.value && checkOutDate.value < this.value) {
            checkOutDate.value = this.value;
        }
    });
}

// Section Management
function showSection(sectionName) {
    // Hide all sections
    document.querySelectorAll('.content-section').forEach(section => {
        section.classList.remove('active');
    });

    // Remove active class from all nav links
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
    });

    // Show target section and activate corresponding nav link
    document.getElementById(sectionName).classList.add('active');
    document.querySelector(`[data-section="${sectionName}"]`).classList.add('active');

    currentSection = sectionName;

    // Load section-specific data
    switch (sectionName) {
        case 'dashboard':
            loadDashboard();
            break;
        case 'rooms':
            loadRooms();
            break;
        case 'guests':
            loadGuests();
            break;
        case 'reservations':
            loadReservations();
            break;
        case 'reports':
            loadReports();
            break;
    }
}

// API Functions
async function apiCall(endpoint, options = {}) {
    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, {
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            },
            ...options
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        return await response.json();
    } catch (error) {
        console.error('API call failed:', error);
        showNotification('Error connecting to server. Please try again.', 'error');
        throw error;
    }
}

// Notification System
function showNotification(message, type = 'info') {
    const notification = document.getElementById('notification');
    notification.textContent = message;
    notification.className = `notification ${type} show`;

    setTimeout(() => {
        notification.classList.remove('show');
    }, 3000);
}

// Dashboard Functions
async function loadDashboard() {
    try {
        const [occupancyReport, revenueReport] = await Promise.all([
            apiCall('/reports/occupancy'),
            apiCall('/reports/revenue')
        ]);

        document.getElementById('total-rooms').textContent = occupancyReport.total_rooms;
        document.getElementById('available-rooms').textContent = occupancyReport.available_rooms;
        document.getElementById('occupied-rooms').textContent = occupancyReport.occupied_rooms;
        document.getElementById('total-revenue').textContent = `$${revenueReport.total_revenue}`;
    } catch (error) {
        console.error('Error loading dashboard:', error);
    }
}

// Room Management
async function loadRooms() {
    try {
        rooms = await apiCall('/rooms');
        displayRooms(rooms);
    } catch (error) {
        console.error('Error loading rooms:', error);
    }
}

function displayRooms(roomsToDisplay) {
    const container = document.getElementById('rooms-container');

    if (roomsToDisplay.length === 0) {
        container.innerHTML = '<div class="no-data">No rooms found</div>';
        return;
    }

    container.innerHTML = roomsToDisplay.map(room => `
        <div class="room-card">
            <div class="room-header">
                <div class="room-number">Room ${room.room_number}</div>
                <div class="room-type">${room.room_type}</div>
            </div>
            <div class="room-body">
                <div class="room-price">$${room.price}/night</div>
                <div class="room-amenities">
                    ${room.amenities.map(amenity =>
        `<span class="amenity-tag">${amenity}</span>`
    ).join('')}
                </div>
                <div class="room-status">
                    <span class="status-badge ${room.is_available ? 'status-available' : 'status-occupied'}">
                        ${room.is_available ? 'Available' : 'Occupied'}
                    </span>
                    <button class="btn btn-danger btn-sm" onclick="deleteRoom('${room.room_number}')">
                        <i class="fas fa-trash"></i> Delete
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

function filterRooms() {
    const typeFilter = document.getElementById('room-type-filter').value;
    const availabilityFilter = document.getElementById('availability-filter').value;

    let filteredRooms = rooms;

    if (typeFilter) {
        filteredRooms = filteredRooms.filter(room => room.room_type === typeFilter);
    }

    if (availabilityFilter === 'available') {
        filteredRooms = filteredRooms.filter(room => room.is_available);
    } else if (availabilityFilter === 'occupied') {
        filteredRooms = filteredRooms.filter(room => !room.is_available);
    }

    displayRooms(filteredRooms);
}

function showRoomModal() {
    document.getElementById('room-modal').style.display = 'block';
}

function closeRoomModal() {
    document.getElementById('room-modal').style.display = 'none';
    document.getElementById('room-form').reset();
}

async function addRoom(event) {
    event.preventDefault();

    const formData = new FormData(event.target);
    const amenities = Array.from(document.querySelectorAll('input[name="amenities"]:checked'))
        .map(checkbox => checkbox.value);

    const roomData = {
        room_number: document.getElementById('room-number').value,
        room_type: document.getElementById('room-type').value,
        price: parseFloat(document.getElementById('room-price').value),
        amenities: amenities
    };

    try {
        await apiCall('/rooms', {
            method: 'POST',
            body: JSON.stringify(roomData)
        });

        showNotification('Room added successfully!', 'success');
        closeRoomModal();
        loadRooms();
        loadDashboard(); // Refresh dashboard stats
    } catch (error) {
        showNotification('Error adding room. Please try again.', 'error');
    }
}

async function deleteRoom(roomNumber) {
    if (!confirm(`Are you sure you want to delete Room ${roomNumber}?`)) {
        return;
    }

    try {
        await apiCall(`/rooms/${roomNumber}`, {
            method: 'DELETE'
        });

        showNotification('Room deleted successfully!', 'success');
        loadRooms();
        loadDashboard();
    } catch (error) {
        showNotification('Error deleting room. Please try again.', 'error');
    }
}

// Guest Management
async function loadGuests() {
    try {
        guests = await apiCall('/guests');
        displayGuests(guests);
    } catch (error) {
        console.error('Error loading guests:', error);
    }
}

function displayGuests(guestsToDisplay) {
    const tableBody = document.getElementById('guests-table');

    if (guestsToDisplay.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="5" class="no-data">No guests found</td></tr>';
        return;
    }

    tableBody.innerHTML = guestsToDisplay.map(guest => `
        <tr>
            <td>${guest.guest_id}</td>
            <td>${guest.name}</td>
            <td>${guest.email}</td>
            <td>${guest.phone}</td>
            <td>
                <button class="btn btn-danger btn-sm" onclick="deleteGuest('${guest.guest_id}')">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

function showGuestModal() {
    document.getElementById('guest-modal').style.display = 'block';
}

function closeGuestModal() {
    document.getElementById('guest-modal').style.display = 'none';
    document.getElementById('guest-form').reset();
}

async function addGuest(event) {
    event.preventDefault();

    const guestData = {
        guest_id: document.getElementById('guest-id').value,
        name: document.getElementById('guest-name').value,
        email: document.getElementById('guest-email').value,
        phone: document.getElementById('guest-phone').value,
        address: document.getElementById('guest-address').value
    };

    try {
        await apiCall('/guests', {
            method: 'POST',
            body: JSON.stringify(guestData)
        });

        showNotification('Guest added successfully!', 'success');
        closeGuestModal();
        loadGuests();
    } catch (error) {
        showNotification('Error adding guest. Please try again.', 'error');
    }
}

// Reservation Management
async function loadReservations() {
    try {
        reservations = await apiCall('/reservations');
        displayReservations(reservations);
    } catch (error) {
        console.error('Error loading reservations:', error);
    }
}

function displayReservations(reservationsToDisplay) {
    const tableBody = document.getElementById('reservations-table');

    if (reservationsToDisplay.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="8" class="no-data">No reservations found</td></tr>';
        return;
    }

    tableBody.innerHTML = reservationsToDisplay.map(reservation => {
        const guest = guests.find(g => g.guest_id === reservation.guest_id);
        const room = rooms.find(r => r.room_number === reservation.room_number);
        const guestName = guest ? guest.name : 'Unknown Guest';
        const roomInfo = room ? `Room ${room.room_number} (${room.room_type})` : 'Unknown Room';

        return `
            <tr>
                <td>${reservation.reservation_id}</td>
                <td>${guestName}</td>
                <td>${roomInfo}</td>
                <td>${formatDate(reservation.check_in_date)}</td>
                <td>${formatDate(reservation.check_out_date)}</td>
                <td>$${reservation.total_amount}</td>
                <td>
                    <span class="status-badge status-${reservation.status}">
                        ${reservation.status}
                    </span>
                </td>
                <td>
                    ${reservation.status === 'confirmed' ? `
                        <button class="btn btn-success btn-sm" onclick="checkIn('${reservation.reservation_id}')">
                            <i class="fas fa-sign-in-alt"></i> Check In
                        </button>
                        <button class="btn btn-danger btn-sm" onclick="cancelReservation('${reservation.reservation_id}')">
                            <i class="fas fa-times"></i> Cancel
                        </button>
                    ` : ''}
                    ${reservation.status === 'checked-in' ? `
                        <button class="btn btn-warning btn-sm" onclick="checkOut('${reservation.reservation_id}')">
                            <i class="fas fa-sign-out-alt"></i> Check Out
                        </button>
                    ` : ''}
                </td>
            </tr>
        `;
    }).join('');
}

function showReservationModal() {
    // Load guests and available rooms for dropdowns
    loadGuestsForReservation();
    loadAvailableRoomsForReservation();

    document.getElementById('reservation-modal').style.display = 'block';
}

function closeReservationModal() {
    document.getElementById('reservation-modal').style.display = 'none';
    document.getElementById('reservation-form').reset();
}

function loadGuestsForReservation() {
    const guestSelect = document.getElementById('reservation-guest');
    guestSelect.innerHTML = '<option value="">Select Guest</option>' +
        guests.map(guest =>
            `<option value="${guest.guest_id}">${guest.name} (${guest.guest_id})</option>`
        ).join('');
}

async function loadAvailableRoomsForReservation() {
    try {
        const availableRooms = await apiCall('/rooms/available');
        const roomSelect = document.getElementById('reservation-room');
        roomSelect.innerHTML = '<option value="">Select Room</option>' +
            availableRooms.map(room =>
                `<option value="${room.room_number}">Room ${room.room_number} (${room.room_type}) - $${room.price}/night</option>`
            ).join('');
    } catch (error) {
        console.error('Error loading available rooms:', error);
    }
}

async function makeReservation(event) {
    event.preventDefault();

    const reservationData = {
        reservation_id: document.getElementById('reservation-id').value,
        guest_id: document.getElementById('reservation-guest').value,
        room_number: document.getElementById('reservation-room').value,
        check_in_date: document.getElementById('check-in-date').value,
        check_out_date: document.getElementById('check-out-date').value
    };

    try {
        await apiCall('/reservations', {
            method: 'POST',
            body: JSON.stringify(reservationData)
        });

        showNotification('Reservation made successfully!', 'success');
        closeReservationModal();
        loadReservations();
        loadRooms();
        loadDashboard();
    } catch (error) {
        showNotification('Error making reservation. Please try again.', 'error');
    }
}

async function checkIn(reservationId) {
    try {
        await apiCall(`/reservations/${reservationId}/checkin`, {
            method: 'PUT'
        });

        showNotification('Check-in successful!', 'success');
        loadReservations();
        loadRooms();
        loadDashboard();
    } catch (error) {
        showNotification('Error during check-in. Please try again.', 'error');
    }
}

async function checkOut(reservationId) {
    try {
        await apiCall(`/reservations/${reservationId}/checkout`, {
            method: 'PUT'
        });

        showNotification('Check-out successful!', 'success');
        loadReservations();
        loadRooms();
        loadDashboard();
    } catch (error) {
        showNotification('Error during check-out. Please try again.', 'error');
    }
}

async function cancelReservation(reservationId) {
    if (!confirm('Are you sure you want to cancel this reservation?')) {
        return;
    }

    try {
        await apiCall(`/reservations/${reservationId}/cancel`, {
            method: 'PUT'
        });

        showNotification('Reservation cancelled successfully!', 'success');
        loadReservations();
        loadRooms();
        loadDashboard();
    } catch (error) {
        showNotification('Error cancelling reservation. Please try again.', 'error');
    }
}

// Reports
async function loadReports() {
    try {
        const [occupancyReport, revenueReport] = await Promise.all([
            apiCall('/reports/occupancy'),
            apiCall('/reports/revenue')
        ]);

        document.getElementById('report-total-rooms').textContent = occupancyReport.total_rooms;
        document.getElementById('report-occupied').textContent = occupancyReport.occupied_rooms;
        document.getElementById('report-available').textContent = occupancyReport.available_rooms;
        document.getElementById('report-occupancy-rate').textContent = `${occupancyReport.occupancy_rate}%`;

        document.getElementById('report-total-revenue').textContent = `$${revenueReport.total_revenue}`;
        document.getElementById('report-total-reservations').textContent = revenueReport.total_reservations;
    } catch (error) {
        console.error('Error loading reports:', error);
    }
}

// Utility Functions
function formatDate(dateString) {
    return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

// Close modals when clicking outside
window.onclick = function (event) {
    const modals = document.getElementsByClassName('modal');
    for (let modal of modals) {
        if (event.target === modal) {
            modal.style.display = 'none';
        }
    }
}