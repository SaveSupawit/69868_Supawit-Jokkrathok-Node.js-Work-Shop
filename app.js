var createError = require('http-errors');
var express = require('express');
var path = require('path');
var cookieParser = require('cookie-parser');
var logger = require('morgan');
var cors = require('cors');
require('dotenv').config();
require('./db.js');

var indexRouter = require('./routes/index');
var v1Router = require('./routes/v1');
var { sendResponse } = require('./utils/response');

var app = express();
app.use(cors());

// view engine setup
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'jade');

app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

app.use('/', indexRouter);
app.use('/api/v1', v1Router);

// catch 404 and forward to error handler
app.use(function (req, res, next) {
  if (req.originalUrl.startsWith('/api')) {
    return sendResponse(res, 404, 'Endpoint not found', null);
  }
  return next(createError(404));
});

// error handler
app.use(function (err, req, res, next) {
  if (req.originalUrl.startsWith('/api')) {
    if (err.type === 'entity.parse.failed' || err.name === 'MulterError' || err.name === 'ValidationError') {
      return sendResponse(res, 400, err.message, null);
    }
    const status = err.status || 500;
    return sendResponse(res, status, err.message || 'Internal server error', null);
  }

  // set locals, only providing error in development
  res.locals.message = err.message;
  res.locals.error = req.app.get('env') === 'development' ? err : {};

  // render the error page
  res.status(err.status || 500);
  res.render('error');
});

module.exports = app;
