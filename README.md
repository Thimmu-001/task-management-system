# TaskFlow - Task Management System

A modern, full-stack task management application inspired by Trello, built with the MERN stack (MongoDB, Express.js, React, Node.js).

## Features

### Core Functionality
- **User Authentication**: Secure registration and login with JWT tokens
- **Board Management**: Create, edit, and delete boards with customizable colors
- **List Organization**: Organize tasks into customizable lists
- **Card Management**: Create, edit, and delete task cards with rich details
- **Drag & Drop**: Intuitive drag-and-drop interface for reordering lists and cards
- **Real-time Updates**: Live collaboration with Socket.io integration

### Advanced Features
- **Task Assignment**: Assign tasks to team members
- **Due Dates**: Set and track task deadlines with visual indicators
- **Labels & Tags**: Organize tasks with color-coded labels
- **Comments**: Collaborate with team members through comments
- **Attachments**: Upload and manage file attachments
- **Member Management**: Invite team members to boards
- **Public/Private Boards**: Control board visibility
- **Responsive Design**: Works seamlessly on desktop and mobile devices

## Tech Stack

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MongoDB** - Database
- **Mongoose** - ODM for MongoDB
- **Socket.io** - Real-time communication
- **JWT** - Authentication
- **bcryptjs** - Password hashing
- **express-validator** - Input validation

### Frontend
- **React 18** - UI library
- **React Router** - Client-side routing
- **@dnd-kit** - Drag and drop functionality
- **Socket.io-client** - Real-time updates
- **Axios** - HTTP client
- **React Hot Toast** - Notifications
- **Lucide React** - Icons
- **date-fns** - Date utilities

## Installation & Setup

### Prerequisites
- Node.js (v14 or higher)
- MongoDB (local or cloud instance)
- npm or yarn

### Backend Setup

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd task-management-system
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Configuration**
   ```bash
   cp env.example .env
   ```
   
   Update the `.env` file with your configuration:
   ```env
   NODE_ENV=development
   PORT=5000
   MONGODB_URI=mongodb://localhost:27017/task-management
   JWT_SECRET=your_jwt_secret_key_here
   JWT_EXPIRE=7d
   ```

4. **Start the backend server**
   ```bash
   npm run dev
   ```

### Frontend Setup

1. **Navigate to client directory**
   ```bash
   cd client
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the development server**
   ```bash
   npm start
   ```

The application will be available at `http://localhost:3000`

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user

### Boards
- `GET /api/boards` - Get user's boards
- `GET /api/boards/:id` - Get single board
- `POST /api/boards` - Create new board
- `PUT /api/boards/:id` - Update board
- `DELETE /api/boards/:id` - Delete board
- `POST /api/boards/:id/members` - Add member to board

### Lists
- `POST /api/lists` - Create new list
- `PUT /api/lists/:id` - Update list
- `DELETE /api/lists/:id` - Delete list
- `PUT /api/lists/:id/reorder` - Reorder lists

### Cards
- `GET /api/cards/:id` - Get single card
- `POST /api/cards` - Create new card
- `PUT /api/cards/:id` - Update card
- `DELETE /api/cards/:id` - Delete card
- `POST /api/cards/:id/assign` - Assign user to card
- `DELETE /api/cards/:id/assign/:userId` - Remove user from card
- `POST /api/cards/:id/comments` - Add comment to card

## Project Structure

```
task-management-system/
├── client/                 # React frontend
│   ├── public/
│   ├── src/
│   │   ├── components/     # React components
│   │   │   ├── auth/       # Authentication components
│   │   │   ├── board/      # Board-related components
│   │   │   └── common/     # Shared components
│   │   ├── contexts/       # React contexts
│   │   └── App.js
│   └── package.json
├── models/                 # MongoDB models
├── routes/                 # Express routes
├── middleware/             # Custom middleware
├── server.js              # Main server file
├── package.json
└── README.md
```

## Usage

### Getting Started
1. **Register** a new account or **login** with existing credentials
2. **Create a board** from the dashboard
3. **Add lists** to organize your tasks
4. **Create cards** within lists to represent individual tasks
5. **Drag and drop** cards between lists or reorder them
6. **Add details** to cards including due dates, assignments, and comments
7. **Invite team members** to collaborate on boards

### Board Management
- Click "Create new board" to start a new project
- Choose from various color themes for visual organization
- Set boards as public or private
- Invite team members by email

### Task Organization
- Create lists to represent different stages or categories
- Add cards for individual tasks
- Use labels for quick categorization
- Set due dates with visual indicators
- Assign tasks to team members

### Collaboration
- Real-time updates when team members make changes
- Comment on cards for discussion
- Upload attachments for relevant files
- Track progress with completion status

## Deployment

### Heroku Deployment

1. **Install Heroku CLI**
   ```bash
   npm install -g heroku
   ```

2. **Login to Heroku**
   ```bash
   heroku login
   ```

3. **Create Heroku app**
   ```bash
   heroku create your-app-name
   ```

4. **Set environment variables**
   ```bash
   heroku config:set NODE_ENV=production
   heroku config:set MONGODB_URI=your_mongodb_connection_string
   heroku config:set JWT_SECRET=your_jwt_secret
   heroku config:set JWT_EXPIRE=7d
   ```

5. **Deploy**
   ```bash
   git push heroku main
   ```

### Docker Deployment

1. **Build the image**
   ```bash
   docker build -t task-management-system .
   ```

2. **Run the container**
   ```bash
   docker run -p 5000:5000 task-management-system
   ```

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Support

If you encounter any issues or have questions, please:
1. Check the existing issues on GitHub
2. Create a new issue with detailed information
3. Contact the development team

## Acknowledgments

- Inspired by Trello's user interface and functionality
- Built with modern web technologies and best practices
- Designed for scalability and maintainability
