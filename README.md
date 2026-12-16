🏏 NMS CRIC Auction – Cricket Auction Management System

<p align="center">
  <strong>A Complete Web-Based Cricket Auction & Player Bidding Platform</strong>
</p><p align="center">
  A modern cricket auction management system designed to manage cricket tournaments, teams, players, and real-time bidding with ease.
</p>---

📌 About the Project

NMS CRIC Auction is a full-stack web application developed to simplify and digitize the cricket auction process. The platform provides a centralized system for creating and managing cricket auctions, registering players, managing teams, conducting live bidding, and tracking auction results.

The system simulates professional cricket auction functionality, inspired by IPL-style bidding mechanisms, with dynamic bid increments, auction timers, and real-time auction management.

It also integrates Google Forms API to simplify player registration and includes QR code-based registration for a faster and more convenient user experience.

✨ Key Features

🏆 Auction Management

- Create and manage multiple cricket auctions.
- Organize auction details and configurations.
- Conduct live player bidding.
- Manage auction progress through an interactive dashboard.

👤 Player Management

- Register players individually.
- Bulk player registration through Google Forms integration.
- Automatically synchronize registered players with the auction dashboard.
- Manage player information and auction status.
- Track sold and unsold players.

🛡️ Team Management

- Create and manage cricket teams.
- Upload and manage team logos.
- Organize teams participating in the auction.

🔨 Live Bidding System

- Conduct live cricket player auctions.
- Dynamic bid increment rules.
- Real-time bid updates.
- Auction timer functionality.
- Manage sold and unsold player records.

📱 QR Code Registration

- Generate QR codes for player registration.
- Scan QR codes to access the registration form.
- Simplify the player registration process.

🔄 Google Forms Integration

- Connect Google Forms with the application.
- Retrieve registered player information through API integration.
- Synchronize newly registered players using the Sync button.
- Open, close, or reopen the registration form whenever required.

📊 Dashboard & Reports

- Interactive auction dashboard.
- Auction statistics and analytics.
- Track team and player information.
- Export auction results to Excel.

📱 Responsive Design

- Modern and user-friendly interface.
- Responsive layout for desktop, tablet, and mobile devices.
- Designed with a focus on usability and smooth navigation.

---

🛠️ Technology Stack

Technology| Purpose
React.js| Frontend development
Tailwind CSS| UI styling and responsive design
Node.js| Backend runtime environment
Express.js| Backend API development
MongoDB| Database management
Google Forms API Integration| Player registration and synchronization
QR Code| Quick player registration
Excel Export| Auction result reporting

---

🏗️ System Architecture

The application follows a full-stack architecture:

             USER
               |
               v
       REACT.JS FRONTEND
               |
          REST APIs
               |
               v
       NODE.JS + EXPRESS
               |
               v
           MONGODB
               |
       DATA MANAGEMENT

       GOOGLE FORMS
               |
         API INTEGRATION
               |
               v
       PLAYER SYNCHRONIZATION

---

⚙️ Installation & Setup

Follow these steps to run the project locally.

1. Clone the Repository

git clone YOUR_GITHUB_REPOSITORY_URL

2. Navigate to the Project Directory

cd NMS-CRIC-Auction

3. Install Frontend Dependencies

Navigate to your frontend directory:

cd frontend
npm install

4. Install Backend Dependencies

Navigate to your backend directory:

cd ../backend
npm install

5. Configure Environment Variables

Create a ".env" file inside your backend directory.

Example:

PORT=8000
MONGO_URI=your_mongodb_connection_string

Add any additional environment variables required by your Google Forms integration.

Important: Never upload database credentials, API keys, or other sensitive configuration details to GitHub.

6. Run the Backend

npm start

7. Run the Frontend

Open another terminal:

cd frontend
npm run dev

Open the local development URL displayed in your terminal.

Note: Update the folder names and commands if your actual project structure or package scripts are different.

---

🚀 How to Use

1. Launch the application.
2. Create a new cricket auction.
3. Add participating teams and upload their logos.
4. Configure player registration using Google Forms.
5. Generate a QR code and share it with players.
6. Synchronize registered players using the Sync button.
7. Start the live auction.
8. Select a player and begin the bidding process.
9. Manage bids using the dynamic bid increment system.
10. Mark players as Sold or Unsold.
11. Monitor auction statistics through the dashboard.
12. Export the final auction results to Excel.

---

🎯 Project Objectives

- Digitize traditional cricket auction processes.
- Reduce manual work in player registration and team management.
- Provide an efficient and transparent bidding experience.
- Simplify auction administration.
- Improve accuracy in tracking player sales and team budgets.
- Provide a centralized platform for cricket tournament organizers.

---

🔮 Future Improvements

- User authentication and role-based access control.
- WebSocket-based real-time bidding across multiple devices.
- Advanced auction analytics and reporting.
- Player performance statistics and categorization.
- Enhanced auction history and management.
- Cloud deployment and online accessibility.

---

👨‍💻 Developer

MRM. Nimas

Full Stack Web Development Project

📧 Email: nimasrfk.off@gmail.com

---

🤝 Contributions

Suggestions, feedback, and contributions are welcome. Feel free to fork this repository and submit a pull request.

---

📜 License

This project is developed for educational and practical use. Please contact the developer for permission before redistributing or using it commercially.

---

<p align="center">
  <strong>🏏 NMS CRIC Auction</strong><br>
  <i>Making Cricket Auctions Smarter, Faster, and Easier!</i>
</p>
