import './App.css'

import { createExample } from './api'

function App() {


  return (
    <main className="dashboard">
      <header className="dashboard-header">
        <div>
          <p className='greeting'>Let's get moving </p>
          <h1>Your fitness dashboard</h1>
        </div>

        <button 
          type="button" 
          className="start-workout-button"
          onClick={() => createExample("heloo")}
          >
          Start Workout
        </button>
      </header>
    </main>
  )
}

export default App
