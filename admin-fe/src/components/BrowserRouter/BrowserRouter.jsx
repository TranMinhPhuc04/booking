import React, { useLayoutEffect, useState } from 'react';
import { Router } from 'react-router-dom';
import history from '../../history';

const BrowserRouter = ({ basename, children }) => {
  const [state, setState] = useState({
    action: history.action,
    location: history.location,
  });

  useLayoutEffect(() => {
    const unlisten = history.listen(({ location, action }) => {
      setState({ location, action });
    });
    return () => unlisten(); // Cleanup listener khi unmount
  }, []);

  return (
    <Router
      basename={basename}
      location={state.location}
      navigationType={state.action}
      navigator={history}
    >
      {children}
    </Router>
  );
};

export default BrowserRouter;
