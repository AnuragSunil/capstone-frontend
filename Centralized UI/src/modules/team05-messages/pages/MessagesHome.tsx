// pages/MessagesHome.tsx
//
// WHY THIS IS THE MODULE'S INTERNAL ROUTER:
//
// The shell's buildRoute() registers /conversations as a single leaf route.
// React Router will not match /conversations/:ticketId because no such route
// exists in the shell's route tree — navigating there produces a 404.
//
// Adding a children[] entry in navigation.config.ts does not fix this because:
//   1. buildRoute strips the leading slash and nests the child under the parent,
//      making "/conversations/:ticketId" resolve to the wrong path
//      /conversations/conversations/:ticketId.
//   2. Parent routes with children[] require <Outlet/> in the parent element.
//      MessagesHome renders content directly — children would silently never mount.
//
// SOLUTION — internal state routing:
//   MessagesHome holds a selectedTicketId state.
//   - null → renders TicketListPage (the conversation list)
//   - "TCK-xxxxx" → renders TicketWorkspace for that ticket
//
// This keeps the shell route tree stable at /conversations and gives Team 5
// full control of its internal view transitions without touching any shared file.
//
import React, { useState } from 'react';
import TicketListPage  from './TicketListPage';
import TicketWorkspace from './TicketWorkspace';

const MessagesHome: React.FC = () => {
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);

  if (selectedTicketId) {
    return (
      <TicketWorkspace
        ticketId={selectedTicketId}
        onBack={() => setSelectedTicketId(null)}
      />
    );
  }

  return <TicketListPage onSelectTicket={setSelectedTicketId} />;
};

export default MessagesHome;
