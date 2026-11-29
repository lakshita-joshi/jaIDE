# Planted Demo Problems

This document is for the presenter/evaluator only. It lists the 4 intentional flaws planted in `demo-project` for testing JAIDE's local AI analysis engine.

| File | Line | Category | Description |
| :--- | :---: | :--- | :--- |
| `services/memberService.js` | 21 | `bug` | **Null / Undefined Property Access:** Accesses `member.activeLoans.length` without checking if `member` exists when an invalid member ID is provided. |
| `routes/books.js` | 43 | `bug` | **Missing Await:** Invokes asynchronous method `bookService.createBook(req.body)` without `await`, resulting in an unresolved Promise returned in the HTTP response envelope. |
| `models/bookModel.js` | 58 | `security` | **Unsanitized Query Concatenation:** Concatenates raw user input (`category`) directly into a SQL/filter query string without sanitization or parameterized inputs. |
| `services/bookService.js` | 46 | `style` | **Naming Convention Violation:** Function `calculate_late_fee` is named in `snake_case`, violating the project style guide which mandates `camelCase` (`calculateLateFee`). |
