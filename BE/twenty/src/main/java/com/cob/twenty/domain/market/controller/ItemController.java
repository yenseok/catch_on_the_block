package com.cob.twenty.domain.market.controller;

import com.cob.twenty.domain.market.service.ItemService;
import com.cob.twenty.domain.market.service.ItemServiceImpl;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;

@Controller
@RequiredArgsConstructor
@RequestMapping("/api/market/items")
public class ItemController {

  private final ItemService itemService;


}
