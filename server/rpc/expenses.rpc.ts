import * as expensesService from "../../src/core/services/expenses.service";
import { requirePermission, type ServiceActor } from "../../src/core/permissions";
import type { Db } from "../../src/db/engine";
import { a, defineService, type Fn } from "./helpers";

export const expenses = defineService({
  createExpense: a(expensesService.createExpense as Fn),
  updateExpense: a(expensesService.updateExpense as Fn),
  voidExpense: a(expensesService.voidExpense as Fn),
  unvoidExpense: a(expensesService.unvoidExpense as Fn),
  getExpenseById: a(expensesService.getExpenseById as Fn),
  listExpenses: a(expensesService.listExpenses as Fn),
  // Was p() (no login).
  listCategories: a(((db: Db, actor: ServiceActor, includeInactive?: boolean) => {
    requirePermission(actor, "expenses.view");
    return expensesService.listCategories(db, includeInactive);
  }) as Fn),
  createCategory: a(expensesService.createCategory as Fn),
  setCategoryActive: a(expensesService.setCategoryActive as Fn),
  expenseStats: a(expensesService.expenseStats as Fn),
});
