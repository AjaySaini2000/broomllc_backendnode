const globalErrorHandler = (err, req, res, next) => {
    console.error(err.stack);
    
    // Optionally, set a default error status code if not set
    const statusCode = err.statusCode || 500;
    
    res.status(statusCode).json({
      status: "error",
      message: err.message || "Internal Server Error"
    });
  };
  
  export default globalErrorHandler;