import React from 'react';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('[Super Admin ErrorBoundary]:', error, errorInfo);
  }

  reset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          style={{
            minHeight: '60vh',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '32px',
            textAlign: 'center',
            fontFamily: 'Geist, system-ui, sans-serif',
            color: '#203b30',
          }}
        >
          <h2 style={{ fontSize: '20px', fontWeight: 700, color: '#103f31', marginBottom: '8px' }}>
            Something went wrong in this view
          </h2>
          <p style={{ fontSize: '13px', color: '#5a7263', maxWidth: '420px', marginBottom: '16px' }}>
            {this.state.error?.message || 'An unexpected rendering error occurred.'}
          </p>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              type="button"
              onClick={this.reset}
              style={{
                padding: '9px 16px',
                borderRadius: '8px',
                border: '1px solid #103f31',
                backgroundColor: '#103f31',
                color: '#ffffff',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Try again
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{
                padding: '9px 16px',
                borderRadius: '8px',
                border: '1px solid #d5e1d7',
                backgroundColor: '#ffffff',
                color: '#203b30',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Reload page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default ErrorBoundary;
