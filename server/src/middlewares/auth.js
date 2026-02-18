const jwt = require('jsonwebtoken');

/**
 * Middleware để authenticate JWT token
 * Sử dụng cho các protected routes
 */
const authenticateToken = (req, res, next) => {
  // Lấy token từ header Authorization
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ 
      success: false, 
      message: 'Access token is required' 
    });
  }

  // Verify token
  jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key', (err, user) => {
    if (err) {
      return res.status(403).json({ 
        success: false, 
        message: 'Invalid or expired token' 
      });
    }

    // Lưu user info vào request
    req.user = user;
    next();
  });
};

/**
 * Middleware để tạo token (dùng khi login/register)
 */
const generateToken = (userId) => {
  return jwt.sign(
    { id: userId },
    process.env.JWT_SECRET || 'your-secret-key',
    { expiresIn: '7d' } // Token hết hạn sau 7 ngày
  );
};

module.exports = {
  authenticateToken,
  generateToken
};