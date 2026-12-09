import React, { useEffect, useState } from 'react';
import { Text } from '@forge/react';
import { invoke } from '@forge/bridge';

// T02 hello-world panel. Full ShipCheck panel lands in T07.
const App = () => {
  const [text, setText] = useState(null);

  useEffect(() => {
    invoke('getText')
      .then(setText)
      .catch(() => setText('ShipCheck'));
  }, []);

  return <Text>{text ? `${text} — open an epic to review its release readiness.` : 'ShipCheck'}</Text>;
};

export default App;
