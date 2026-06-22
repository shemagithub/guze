import { getUserLoginHistory, getLoginStatistics } from '../services/loginHistoryService.js';

// Get user login history
export async function getLoginHistory(req, res) {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }

    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const result = await getUserLoginHistory(userId, parseInt(limit), parseInt(offset));

    if (!result.success) {
      return res.status(500).json({
        success: false,
        message: 'Failed to fetch login history',
        error: result.error
      });
    }

    res.json({
      success: true,
      data: {
        logins: result.logins,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: result.total,
          hasMore: result.hasMore,
          totalPages: Math.ceil(result.total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Error in getLoginHistory controller:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch login history',
      error: error.message
    });
  }
}

// Get login statistics
export async function getLoginStats(req, res) {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }

    const result = await getLoginStatistics(userId);

    if (!result.success) {
      return res.status(500).json({
        success: false,
        message: 'Failed to fetch login statistics',
        error: result.error
      });
    }

    res.json({
      success: true,
      data: result.statistics
    });
  } catch (error) {
    console.error('Error in getLoginStats controller:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch login statistics',
      error: error.message
    });
  }
}
