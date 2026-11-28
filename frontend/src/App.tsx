import { useState } from 'react'
import './App.css'
import { createWorkout } from './api'
import { createExample } from './api'

function App() {
const [workoutName, setWorkoutName] = useState("")
const [isWorkoutFormOpen, setIsWorkoutFormOpen] = useState(false)
async function handleSaveWorkout (){
  try {
    await createWorkout(workoutName.trim())
    setWorkoutName('')
    setIsWorkoutFormOpen(false)
  } catch (error) {
    console.error("could now save workout: ", error)
  }
}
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
          onClick={() => setIsWorkoutFormOpen(true)}
          >
          Start Workout
        </button>
      </header>
      {isWorkoutFormOpen && (
        <section className="workout-form">
          <h2>New workout</h2>
          <label htmlFor="workout-name">Workout name</label>
          <input
          id="workout-name"
          type="text"
          placeholder="For example, Push Day"
          value={workoutName}
          onChange={(event) => setWorkoutName(event.target.value)}
        />
        <button
        type="button"
        disabled={workoutName.trim() === ''}
        onClick = {handleSaveWorkout}
        >
          Save Workout
        </button>
          <button
          type="button"
          onClick={() => {
            setIsWorkoutFormOpen(false)
            setWorkoutName('')
          }}
          >
            Cancel
          </button>
        </section>
      )}
    </main>
  )
}

export default App
