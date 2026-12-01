
let io;

const setIO = (socketIO) => {
  io = socketIO;
};

// Send an update to a specific student's dashboard
const emitStudentQueueUpdate = (studentId, data) => {
  if (!io) return;

  io.to(`user:${studentId}`).emit("queue:update", data);
};

module.exports = {
  setIO,
  emitStudentQueueUpdate,
};
