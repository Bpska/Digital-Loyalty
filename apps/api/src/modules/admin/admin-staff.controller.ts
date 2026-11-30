import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import { SuperAdminGuard } from "../../common/auth/super-admin.guard";
import { CurrentPrincipal } from "../../common/auth/current-principal.decorator";
import type { AuthPrincipal } from "../../common/http/request-context";
import { AdminStaffService } from "./admin-staff.service";
import {
  CreateStaffDto,
  StaffOptionsDto,
  StaffQueryDto,
  UpdateStaffDto,
} from "./admin-staff.dto";

@Controller("admin/staff")
@UseGuards(SuperAdminGuard)
export class AdminStaffController {
  constructor(private readonly staff: AdminStaffService) {}
  @Get() list(@Query() query: StaffQueryDto) {
    return this.staff.list(query);
  }
  @Get("options") options(@Query() query: StaffOptionsDto) {
    return this.staff.options(query);
  }
  @Get(":id") detail(@Param("id", ParseUUIDPipe) id: string) {
    return this.staff.detail(id);
  }
  @Post() create(
    @CurrentPrincipal() p: AuthPrincipal,
    @Body() dto: CreateStaffDto,
  ) {
    return this.staff.create(p.userId, dto);
  }
  @Patch(":id") update(
    @CurrentPrincipal() p: AuthPrincipal,
    @Param("id", ParseUUIDPipe) id: string,
    @Body() dto: UpdateStaffDto,
  ) {
    return this.staff.update(p.userId, id, dto);
  }
}
