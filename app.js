const express = require('express')
const {open} = require('sqlite')
const sqlite3 = require('sqlite3')
const path = require('path')
const app = express()
app.use(express.json())
const {format, isValid} = require('date-fns')

const dbPath = path.join(__dirname, 'todoApplication.db')
let db = null

const validStatuses = ['TO DO', 'IN PROGRESS', 'DONE']
const validPriorities = ['HIGH', 'MEDIUM', 'LOW']
const validCategories = ['WORK', 'HOME', 'LEARNING']

const initializeTheDatabase = async () => {
  try {
    db = await open({
      filename: dbPath,
      driver: sqlite3.Database,
    })
    app.listen(3000, () => {
      console.log('Server running at http://localhost:3000/')
    })
  } catch (e) {
    console.log(e.message)
  }
}

initializeTheDatabase()

const convertDbObjectToResponseObject = dbObject => {
  return {
    id: dbObject.id,
    todo: dbObject.todo,
    priority: dbObject.priority,
    status: dbObject.status,
    category: dbObject.category,
    dueDate: dbObject.due_date,
  }
}

/// functions for retriving details
const hasOnlyStatus = requestQuery => {
  return requestQuery.status !== undefined
}

const hasOnlyPriority = requestQuery => {
  return requestQuery.priority !== undefined
}

const hasOnlyTodo = requestQuery => {
  return requestQuery.todo !== undefined
}

const hasStatusPriority = requestQuery => {
  return (
    requestQuery.status !== undefined && requestQuery.priority !== undefined
  )
}

const hasStatusCategory = requestQuery => {
  return (
    requestQuery.status !== undefined && requestQuery.category !== undefined
  )
}

const hasOnlyDueDate = requestQuery => {
  return requestQuery.dueDate !== undefined
}

const hasOnlyCategory = requestQuery => {
  return requestQuery.category !== undefined
}

const hasCategoryPriority = requestQuery => {
  return (
    requestQuery.category !== undefined && requestQuery.priority !== undefined
  )
}

app.get('/todos/', async (request, response) => {
  const {status, priority, search_q = '', category} = request.query
  let getQuery = ''
  let data = ''

  switch (true) {
    case hasOnlyStatus(request.query):
      if (!validStatuses.includes(status)) {
        response.status(400)
        response.send('Invalid Todo Status')
        return
      } else {
        getQuery = `
          SELECT * FROM todo
          WHERE 
              status = '${status}';
          `
      }
      break

    case hasOnlyCategory(request.query):
      if (!validCategories.includes(category)) {
        response.status(400)
        response.send('Invalid Todo Category')
        return
      } else {
        getQuery = `
        SELECT * FROM todo
        WHERE 
            category = '${category}';
        `
      }
      break

    case hasOnlyPriority(request.query):
      if (!validPriorities.includes(priority)) {
        response.status(400)
        response.send('Invalid Todo Priority')
        return
      } else {
        getQuery = `
        SELECT * FROM todo
        WHERE 
            priority = '${priority}';
        `
      }
      break

    case hasCategoryPriority(request.query):
      getQuery = `
        SELECT * FROM todo
        WHERE 
            category = '${category}'
            AND priority = '${priority}';
        `
      break

    case hasStatusCategory(request.query):
      getQuery = `
        SELECT * FROM todo
        WHERE 
            category = '${category}'
            AND status = '${status}';
        `
      break

    case hasStatusPriority(request.query):
      getQuery = `
        SELECT * FROM todo
        WHERE 
            status = '${status}'
            AND priority = '${priority}';
        `
      break

    default:
      getQuery = `
            SELECT * FROM todo
            WHERE 
                todo LIKE '%${search_q}%';
            `
      break
  }

  data = await db.all(getQuery)
  response.send(data.map(eachRes => convertDbObjectToResponseObject(eachRes)))
})

/// returns todo based on the todo Id
app.get('/todos/:todoId/', async (request, response) => {
  const {todoId} = request.params
  const getTodo = `
  SELECT * FROM todo 
  WHERE id = ${todoId};
  `

  const getDetails = await db.get(getTodo)
  response.send(convertDbObjectToResponseObject(getDetails))
})

/// list with the given due date
app.get('/agenda/', async (request, response) => {
  const {date} = request.query

  // date validity
  if (!isValid(new Date(date))) {
    response.status(400)
    response.send('Invalid Due Date')
    return
  }

  const formateDate = format(new Date(date), 'yyyy-MM-dd')

  const getTodo = `
  SELECT * FROM todo 
  WHERE 
    due_date = '${formateDate}';
  `
  const getDetails = await db.all(getTodo)
  response.send(
    getDetails.map(eachTodo => convertDbObjectToResponseObject(eachTodo)),
  )
})

/// create a todo item
app.post('/todos/', async (request, response) => {
  const {id, todo, priority, status, category, dueDate} = request.body

  if (!validStatuses.includes(status)) {
    response.status(400)
    response.send('Invalid Todo Status')
    return
  }

  if (!validCategories.includes(category)) {
    response.status(400)
    response.send('Invalid Todo Category')
    return
  }

  if (!validPriorities.includes(priority)) {
    response.status(400)
    response.send('Invalid Todo Priority')
    return
  }
  if (!isValid(new Date(dueDate))) {
    response.status(400)
    response.send('Invalid Due Date')
    return
  }
  const formattedDueDate = format(new Date(dueDate), 'yyyy-MM-dd')
  const addTheTodoQuery = `
  INSERT INTO todo 
  (id,todo,priority,status,category,due_date) 
  VALUES (
    ${id},
    '${todo}',
    '${priority}',
    '${status}',
    '${category}',
    '${formattedDueDate}'
    );
  `
  await db.run(addTheTodoQuery)
  response.send('Todo Successfully Added')
})

// update in todo list
app.put('/todos/:todoId/', async (request, response) => {
  const {todoId} = request.params
  const {todo, priority, status, category, dueDate} = request.body

  let updatedMessage = ''
  let todoQuery = ''

  switch (true) {
    case hasOnlyStatus(request.body):
      if (!validStatuses.includes(status)) {
        response.status(400)
        response.send('Invalid Todo Status')
        return
      } else {
        todoQuery = `
        UPDATE todo 
        SET 
          status = '${status}'
        WHERE 
          id = ${todoId};
        `
        updatedMessage = 'Status Updated'
      }
      break

    case hasOnlyPriority(request.body):
      if (!validPriorities.includes(priority)) {
        response.status(400)
        response.send('Invalid Todo Priority')
        return
      } else {
        todoQuery = `
          UPDATE todo 
          SET 
            priority = '${priority}'
          WHERE 
            id = ${todoId};
          `
        updatedMessage = 'Priority Updated'
      }
      break

    case hasOnlyTodo(request.body):
      todoQuery = `
          UPDATE todo 
          SET 
            todo = '${todo}'
          WHERE 
            id = ${todoId};
          `
      updatedMessage = 'Todo Updated'

      break

    case hasOnlyCategory(request.body):
      if (!validCategories.includes(category)) {
        response.status(400)
        response.send('Invalid Todo Category')
        return
      } else {
        todoQuery = `
          UPDATE todo 
          SET 
            category = '${category}'
          WHERE 
            id = ${todoId};
          `
        updatedMessage = 'Category Updated'
      }
      break

    case hasOnlyDueDate(request.body):
      if (!isValid(new Date(dueDate))) {
        response.status(400)
        response.send('Invalid Due Date')
        return
      }
      const formatedDate = format(new Date(dueDate), 'yyyy-MM-dd')
      todoQuery = `
        UPDATE todo 
        SET 
          due_date = '${formatedDate}'
        WHERE 
          id = ${todoId};
        `
      updatedMessage = 'Due Date Updated'

      break

    default:
      response.status(400)
      response.send('Invalid Update Key')
      return
  }

  await db.run(todoQuery)
  response.send(updatedMessage)
})

//delete the todo item
app.delete('/todos/:todoId/', async (request, response) => {
  const {todoId} = request.params
  const deleteQuery = `
  DELETE FROM todo
  WHERE id = ${todoId};
  `

  await db.run(deleteQuery)
  response.send('Todo Deleted')
})

module.exports = app
