/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useStore } from './store/useStore';
import Dashboard from './components/Dashboard';
import EditorContainer from './components/Editor/EditorContainer';

export default function App() {
  const { activeBookId } = useStore();

  return (
    <div className="w-full h-screen">
      {activeBookId ? (
        <EditorContainer />
      ) : (
        <Dashboard />
      )}
    </div>
  );
}
