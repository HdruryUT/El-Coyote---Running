import { Component } from "react";

// Keeps one broken part from taking the whole app down. `fallback` replaces just that part (null
// hides it); without one, a card offers a way back. Saved data is never touched.
export default class ErrorBoundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error, info) {
    console.error("Something broke:", error, info?.componentStack);
  }
  render() {
    if (!this.state.error) return this.props.children;
    if (this.props.fallback !== undefined) return this.props.fallback;
    return (
      <section className="card" role="alert">
        <div className="card-head"><h2>This page hit a snag</h2></div>
        <p>Your runs, paces and checklists are safe. Reloading usually fixes it.</p>
        <div className="btn-row">
          <button className="btn" onClick={() => window.location.reload()}>Reload</button>
          <button className="btn ghost" onClick={() => this.setState({ error: null })}>Try again</button>
        </div>
      </section>
    );
  }
}
