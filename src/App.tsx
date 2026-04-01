import Flow from './Flow';
import './styles.css';

function App() {
  return (
    <div className="app">
      <header className="app-header">
        <h1>DSL2Flow</h1>
        <p>Serverless Workflow Visualizer</p>
      </header>
      <main className="app-main">
        <Flow />
      </main>
    </div>
  );
}

export default App;
